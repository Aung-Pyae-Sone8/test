import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowLeft,
    CalendarDays,
    CreditCard,
    Mail,
    MapPin,
    PackageCheck,
    Phone,
    ReceiptText,
    Trash2,
    UserRound,
} from 'lucide-react';
import FullPageMessage from '@/components/full-page-message';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { getJson, sendJson } from '@/const/json-tanfer';
import { money, statusTone } from '@/const/data';
import {
    destroy as destroyOrderRoute,
    show as showOrderRoute,
    update as updateOrderRoute,
} from '@/routes/api/v1/orders';
import type { Order } from '@/types/types';

type Props = {
    orderId: number;
    onBackClick: () => void;
    onDeleted: () => void;
};

const orderStatuses = ['pending', 'processing', 'completed', 'cancelled'];
const paymentStatuses = ['unpaid', 'paid', 'refunded'];

export default function AdminOrderDetail({
    orderId,
    onBackClick,
    onDeleted,
}: Props) {
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let isCurrentRequest = true;

        setLoading(true);
        setError('');

        getJson<{ data: Order }>(showOrderRoute.url(orderId))
            .then((payload) => {
                if (!isCurrentRequest) {
                    return;
                }

                setOrder(payload.data);
                document.title = `${payload.data.order_number} - Boutique Admin`;
            })
            .catch(() => {
                if (isCurrentRequest) {
                    setError('This order could not be loaded.');
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setLoading(false);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [orderId]);

    async function updateOrder(
        field: 'status' | 'payment_status',
        value: string,
    ) {
        if (!order) {
            return;
        }

        setUpdating(true);
        setError('');

        try {
            const response = await sendJson<{ data: Order }>(
                updateOrderRoute.url(order.id),
                'PUT',
                { [field]: value },
            );

            setOrder(response.data);
        } catch {
            setError('Could not update this order. Please try again.');
        } finally {
            setUpdating(false);
        }
    }

    async function deleteOrder() {
        if (!order) {
            return;
        }

        if (
            !window.confirm(
                `Delete ${order.order_number}? This removes the order record.`,
            )
        ) {
            return;
        }

        await sendJson<void>(destroyOrderRoute.url(order.id), 'DELETE');
        onDeleted();
    }

    if (loading) {
        return <FullPageMessage title="Loading order details" />;
    }

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button
                    className="w-fit"
                    variant="outline"
                    onClick={onBackClick}
                >
                    <ArrowLeft className="size-4" />
                    Back to orders
                </Button>

                {order && (
                    <Button variant="destructive" onClick={deleteOrder}>
                        <Trash2 className="size-4" />
                        Delete order
                    </Button>
                )}
            </div>

            {error || !order ? (
                <Card className="rounded-lg">
                    <CardContent className="grid min-h-96 place-items-center text-center">
                        <div>
                            <ReceiptText className="mx-auto mb-4 size-10 text-muted-foreground" />
                            <h1 className="text-2xl font-semibold">
                                Order unavailable
                            </h1>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {error || 'This order could not be loaded.'}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <>
                    <Card className="rounded-lg">
                        <CardHeader className="gap-4 md:flex-row md:items-start md:justify-between">
                            <div>
                                <CardDescription>Order details</CardDescription>
                                <CardTitle className="mt-1 text-3xl">
                                    {order.order_number}
                                </CardTitle>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <Badge
                                        variant={
                                            statusTone[order.status] ??
                                            'outline'
                                        }
                                        className="capitalize"
                                    >
                                        {formatStatus(order.status)}
                                    </Badge>
                                    <Badge
                                        variant={
                                            statusTone[order.payment_status] ??
                                            'outline'
                                        }
                                        className="capitalize"
                                    >
                                        Payment{' '}
                                        {formatStatus(order.payment_status)}
                                    </Badge>
                                </div>
                            </div>
                            <div className="text-left md:text-right">
                                <p className="text-sm text-muted-foreground">
                                    Total amount
                                </p>
                                <p className="mt-1 text-3xl font-semibold">
                                    {money.format(order.total)}
                                </p>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    {formatDate(order.ordered_at)}
                                </p>
                            </div>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                            <StatusControl
                                label="Order status"
                                value={order.status}
                                options={orderStatuses}
                                disabled={updating}
                                onChange={(value) =>
                                    updateOrder('status', value)
                                }
                            />
                            <StatusControl
                                label="Payment status"
                                value={order.payment_status}
                                options={paymentStatuses}
                                disabled={updating}
                                onChange={(value) =>
                                    updateOrder('payment_status', value)
                                }
                            />
                        </CardContent>
                    </Card>

                    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
                        <div className="space-y-6">
                            <InfoCard title="Items">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-170 text-sm">
                                        <thead className="border-b text-left text-xs text-muted-foreground">
                                            <tr>
                                                <th className="pb-3 font-medium">
                                                    Product
                                                </th>
                                                <th className="pb-3 font-medium">
                                                    SKU
                                                </th>
                                                <th className="pb-3 text-right font-medium">
                                                    Qty
                                                </th>
                                                <th className="pb-3 text-right font-medium">
                                                    Unit
                                                </th>
                                                <th className="pb-3 text-right font-medium">
                                                    Total
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {(order.items ?? []).map((item) => (
                                                <tr key={item.id}>
                                                    <td className="py-3 font-medium">
                                                        {item.product_name}
                                                    </td>
                                                    <td className="py-3 text-muted-foreground">
                                                        {item.sku || '-'}
                                                    </td>
                                                    <td className="py-3 text-right">
                                                        {item.quantity}
                                                    </td>
                                                    <td className="py-3 text-right">
                                                        {money.format(
                                                            item.unit_price,
                                                        )}
                                                    </td>
                                                    <td className="py-3 text-right font-medium">
                                                        {money.format(
                                                            item.line_total,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </InfoCard>

                            <InfoCard title="Customer and shipping">
                                <div className="grid gap-4 text-sm md:grid-cols-2">
                                    <DetailRow
                                        icon={UserRound}
                                        label="Customer"
                                        value={customerName(order)}
                                    />
                                    <DetailRow
                                        icon={Mail}
                                        label="Email"
                                        value={
                                            order.shipping_email ??
                                            customerEmail(order)
                                        }
                                    />
                                    <DetailRow
                                        icon={Phone}
                                        label="Phone"
                                        value={
                                            order.shipping_phone ??
                                            customerPhone(order)
                                        }
                                    />
                                    <DetailRow
                                        icon={MapPin}
                                        label="Address"
                                        value={shippingAddress(order)}
                                    />
                                </div>
                            </InfoCard>

                            {order.notes && (
                                <InfoCard title="Notes">
                                    <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                                        {order.notes}
                                    </p>
                                </InfoCard>
                            )}
                        </div>

                        <aside className="space-y-6">
                            <InfoCard title="Payment">
                                <div className="space-y-4 text-sm">
                                    <DetailRow
                                        icon={CreditCard}
                                        label="Method"
                                        value={formatStatus(
                                            order.payment_method ??
                                                order.payment?.method ??
                                                'Not provided',
                                        )}
                                    />
                                    <DetailRow
                                        icon={ReceiptText}
                                        label="Transaction ID"
                                        value={order.payment?.transaction_id}
                                    />
                                    <DetailRow
                                        icon={PackageCheck}
                                        label="Payment record status"
                                        value={formatStatus(
                                            order.payment?.status ??
                                                order.payment_status,
                                        )}
                                    />
                                    <DetailRow
                                        icon={CalendarDays}
                                        label="Paid at"
                                        value={formatDate(
                                            order.payment?.paid_at ?? null,
                                        )}
                                    />
                                </div>
                            </InfoCard>

                            <InfoCard title="Summary">
                                <SummaryLine
                                    label="Subtotal"
                                    value={money.format(order.subtotal ?? 0)}
                                />
                                <SummaryLine
                                    label="Discount"
                                    value={money.format(order.discount ?? 0)}
                                />
                                <SummaryLine
                                    label="Tax"
                                    value={money.format(order.tax ?? 0)}
                                />
                                <SummaryLine
                                    label="Shipping"
                                    value={money.format(
                                        order.shipping_fee ?? 0,
                                    )}
                                />
                                <div className="mt-4 border-t pt-4">
                                    <SummaryLine
                                        label="Total"
                                        value={money.format(order.total)}
                                        strong
                                    />
                                </div>
                            </InfoCard>
                        </aside>
                    </div>
                </>
            )}
        </div>
    );
}

function StatusControl({
    label,
    value,
    options,
    disabled,
    onChange,
}: {
    label: string;
    value: string;
    options: string[];
    disabled: boolean;
    onChange: (value: string) => void;
}) {
    return (
        <label className="space-y-2">
            <span className="text-sm font-medium">{label}</span>
            <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm capitalize outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60"
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
            >
                {options.map((option) => (
                    <option key={option} value={option}>
                        {formatStatus(option)}
                    </option>
                ))}
            </select>
        </label>
    );
}

function InfoCard({ title, children }: { title: string; children: ReactNode }) {
    return (
        <Card className="rounded-lg">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    );
}

function DetailRow({
    icon: Icon,
    label,
    value,
}: {
    icon: LucideIcon;
    label: string;
    value: string | null | undefined;
}) {
    return (
        <div className="flex gap-3">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">
                    {label}
                </p>
                <p className="mt-1 break-words">{value || 'Not provided'}</p>
            </div>
        </div>
    );
}

function SummaryLine({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: string;
    strong?: boolean;
}) {
    return (
        <div
            className={`flex items-center justify-between gap-4 py-2 text-sm ${
                strong ? 'font-semibold' : ''
            }`}
        >
            <span className="text-muted-foreground">{label}</span>
            <span>{value}</span>
        </div>
    );
}

function customerName(order: Order): string {
    if (order.shipping_name) {
        return order.shipping_name;
    }

    if (!order.customer) {
        return 'Walk-in customer';
    }

    return typeof order.customer === 'string'
        ? order.customer
        : order.customer.name;
}

function customerEmail(order: Order): string | null | undefined {
    if (!order.customer || typeof order.customer === 'string') {
        return null;
    }

    return order.customer.email;
}

function customerPhone(order: Order): string | null | undefined {
    if (!order.customer || typeof order.customer === 'string') {
        return null;
    }

    return order.customer.phone;
}

function shippingAddress(order: Order): string {
    return (
        [order.shipping_address, order.shipping_city, order.shipping_country]
            .filter(Boolean)
            .join(', ') || 'Not provided'
    );
}

function formatDate(value: string | null): string {
    if (!value) {
        return 'Not provided';
    }

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(new Date(value));
}

function formatStatus(status: string): string {
    return status
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}
