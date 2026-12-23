import { Order, OrderStatus, PaymentStatus } from "@/types";

// Shared in-memory order store attached to globalThis so all Next.js App Router
// route handlers (orders, orders/[id], status, payments/verify) share the same state.
const globalForOrders = globalThis as unknown as {
  globalOrdersStore?: Order[];
};

export const globalOrdersStore: Order[] =
  globalForOrders.globalOrdersStore || [];

globalForOrders.globalOrdersStore = globalOrdersStore;

export function addOrderToStore(order: Order): Order {
  const existingIdx = globalOrdersStore.findIndex((o) => o.id === order.id);
  if (existingIdx >= 0) {
    globalOrdersStore[existingIdx] = order;
  } else {
    globalOrdersStore.unshift(order);
  }
  return order;
}

export function getOrdersFromStore(filterStatus?: string | null): Order[] {
  let orders = [...globalOrdersStore];
  if (filterStatus) {
    orders = orders.filter((o) => o.order_status === filterStatus);
  }
  return orders.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function getOrderFromStore(orderId: string): Order | undefined {
  return globalOrdersStore.find((o) => o.id === orderId);
}

export function updateOrderPaymentInStore(
  orderId: string,
  paymentStatus: PaymentStatus
): Order | undefined {
  const order = globalOrdersStore.find((o) => o.id === orderId);
  if (!order) return undefined;
  order.payment_status = paymentStatus;
  order.updated_at = new Date().toISOString();
  return order;
}

export function updateOrderStatusInStore(
  orderId: string,
  orderStatus: OrderStatus
): Order | undefined {
  const order = globalOrdersStore.find((o) => o.id === orderId);
  if (!order) return undefined;
  order.order_status = orderStatus;
  order.updated_at = new Date().toISOString();
  return order;
}
