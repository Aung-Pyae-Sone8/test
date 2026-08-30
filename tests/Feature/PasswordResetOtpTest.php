<?php

use App\Models\User;
use App\Notifications\PasswordResetOtp;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

test('a password reset otp can be requested', function () {
    Notification::fake();

    $user = User::factory()->create([
        'email' => 'customer@example.com',
    ]);

    $this->postJson(route('password.otp.send'), [
        'email' => $user->email,
    ])->assertOk()
        ->assertJsonPath('message', 'If this email exists, a password reset code has been sent.');

    $user->refresh();

    expect($user->password_reset_otp_code)->not->toBeNull()
        ->and($user->password_reset_otp_expires_at)->not->toBeNull();

    Notification::assertSentTo(
        $user,
        PasswordResetOtp::class,
        fn (PasswordResetOtp $notification) => $notification instanceof ShouldQueue
            && strlen($notification->code) === 6
    );
});

test('requesting a reset otp for an unknown email does not reveal the account status', function () {
    Notification::fake();

    $this->postJson(route('password.otp.send'), [
        'email' => 'missing@example.com',
    ])->assertOk()
        ->assertJsonPath('message', 'If this email exists, a password reset code has been sent.');

    Notification::assertNothingSent();
});

test('a password can be reset with a valid otp', function () {
    $user = User::factory()->create([
        'email' => 'customer@example.com',
        'password' => 'old-password',
        'password_reset_otp_code' => Hash::make('123456'),
        'password_reset_otp_expires_at' => now()->addMinutes(10),
    ]);

    $this->postJson(route('password.otp.reset'), [
        'email' => $user->email,
        'otp' => '123456',
        'password' => 'new-password-123',
        'password_confirmation' => 'new-password-123',
    ])->assertOk()
        ->assertJsonPath('message', 'Your password has been reset. You can now sign in.');

    $user->refresh();

    expect(Hash::check('new-password-123', $user->password))->toBeTrue()
        ->and($user->password_reset_otp_code)->toBeNull()
        ->and($user->password_reset_otp_expires_at)->toBeNull();
});

test('an expired password reset otp is rejected', function () {
    $user = User::factory()->create([
        'email' => 'customer@example.com',
        'password' => 'old-password',
        'password_reset_otp_code' => Hash::make('123456'),
        'password_reset_otp_expires_at' => now()->subMinute(),
    ]);

    $this->postJson(route('password.otp.reset'), [
        'email' => $user->email,
        'otp' => '123456',
        'password' => 'new-password-123',
        'password_confirmation' => 'new-password-123',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['otp']);

    expect(Hash::check('old-password', $user->refresh()->password))->toBeTrue();
});

test('an incorrect password reset otp is rejected', function () {
    $user = User::factory()->create([
        'email' => 'customer@example.com',
        'password' => 'old-password',
        'password_reset_otp_code' => Hash::make('123456'),
        'password_reset_otp_expires_at' => now()->addMinutes(10),
    ]);

    $this->postJson(route('password.otp.reset'), [
        'email' => $user->email,
        'otp' => '654321',
        'password' => 'new-password-123',
        'password_confirmation' => 'new-password-123',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['otp']);

    expect(Hash::check('old-password', $user->refresh()->password))->toBeTrue();
});
