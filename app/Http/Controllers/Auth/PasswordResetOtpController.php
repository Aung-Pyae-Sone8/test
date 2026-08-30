<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class PasswordResetOtpController extends Controller
{
    public function send(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $user = User::query()
            ->where('email', $data['email'])
            ->first();

        if ($user) {
            $user->sendPasswordResetOtpNotification();
        }

        return response()->json([
            'message' => 'If this email exists, a password reset code has been sent.',
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'otp' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
        ]);

        $user = User::query()
            ->where('email', $data['email'])
            ->first();

        if (! $user) {
            return $this->invalidReset('We could not verify this reset request.', 'email');
        }

        if (! $user->password_reset_otp_code || ! $user->password_reset_otp_expires_at || $user->password_reset_otp_expires_at->isPast()) {
            return $this->invalidReset('This reset code has expired. Please request a new code.');
        }

        if (! Hash::check($data['otp'], $user->password_reset_otp_code)) {
            return $this->invalidReset('The reset code is incorrect.');
        }

        $user->forceFill([
            'password' => $data['password'],
            'password_reset_otp_code' => null,
            'password_reset_otp_expires_at' => null,
        ])->save();

        return response()->json([
            'message' => 'Your password has been reset. You can now sign in.',
        ]);
    }

    private function invalidReset(string $message, string $field = 'otp'): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'errors' => [
                $field => [$message],
            ],
        ], 422);
    }
}
