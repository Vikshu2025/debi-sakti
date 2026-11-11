import React, { useMemo, useState } from "react";
import { Boxes, Check, ClipboardList, Package, Plus, X } from "lucide-react";
import {
  AuditEntry,
  SAMAGRI_ORDER_TRANSITIONS,
  SamagriOrderStatus,
  SandboxRole,
  SyntheticCourierShipment,
  SyntheticInventoryItem,
  SyntheticSamagriOrder,
  adjustInventoryStock,
  canPerform,
  changeSamagriOrderStatus,
  isLowStock,
  setInventoryLowStockThreshold,
} from "./puja-admin-operations-model";

const statusLabels: Record<SamagriOrderStatus, string> = {
  received: "Received",
  preparing: "Preparing",
  packing: "Packing",
  "ready-for-handover": "Ready for handover",
  "handed-to-carrier": "Handed to carrier",
  completed: "Completed",
  cancelled: "Cancelled",
};

const transitionLabels: Record<SamagriOrderStatus, string> = {
  received: "Mark received",
  preparing: "Start preparation",
  packing: "Mark packed",
  "ready-for-handover": "Ready for handover",
  "handed-to-carrier": "Mark handed to carrier",
  completed: "Complete order",
  cancelled: "Cancel order",
};

type Props = {
  role: SandboxRole;
  actor: string;
  reason: string;
  orders: SyntheticSamagriOrder[];
  setOrders: React.Dispatch<React.SetStateAction<SyntheticSamagriOrder[]>>;
  shipments: SyntheticCourierShipment[];
  inventory: SyntheticInventoryItem[];
  setInventory: React.Dispatch<React.SetStateAction<SyntheticInventoryItem[]>>;
  selectedOrderId: string;
  setSelectedOrderId: React.Dispatch<React.SetStateAction<string>>;
  onReasonConsumed: () => void;
  onAudit: (entry: AuditEntry) => void;
  onAnnounce: (message: string) => void;
};

function AuditRows({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) return <p className="samagri-empty-audit">No synthetic actions recorded for this item.</p>;
  return <ol className="samagri-audit-list">
    {[...entries].reverse().map((entry, index) => <li key={`${entry.id}-${index}`}>
      <strong>{entry.action}</strong>
      <span>{entry.change}</span>
      <span>{entry.actor} · {entry.role} · {new Date(entry.timestamp).toLocaleString()}</span>
      {entry.reason && <small>Reason: {entry.reason}</small>}
    </li>)}
  </ol>;
}

export function SamagriInventoryWorkspace({
  role,
  actor,
  reason,
  orders,
  setOrders,
  shipments,
  inventory,
  setInventory,
  selectedOrderId,
  setSelectedOrderId,
  onReasonConsumed,
  onAudit,
  onAnnounce,
}: Props) {
  const [section, setSection] = useState<"orders" | "inventory">("orders");
  const [thresholdDrafts, setThresholdDrafts] = useState<Record<string, string>>({});
  const [adjustmentDrafts, setAdjustmentDrafts] = useState<Record<string, string>>({});
  const canViewSamagri = canPerform(role, "view-samagri");
  const canManageSamagri = canPerform(role, "manage-samagri");
  const canManageInventory = canPerform(role, "manage-inventory");
  const selectedOrder = orders.find(order => order.id === selectedOrderId) ?? orders[0];
  const linkedShipment = selectedOrder && shipments.find(shipment => shipment.sourceSamagriOrderId === selectedOrder.id);
  const itemsById = useMemo(() => new Map(inventory.map(item => [item.id, item])), [inventory]);

  const actionReason = () => {
    const normalized = reason.trim();
    if (!normalized) onAnnounce("Add a reason before recording this Samagri or inventory action.");
    return normalized;
  };
  const saveOrderStatus = (status: SamagriOrderStatus) => {
    const why = actionReason();
    if (!why || !selectedOrder) return;
    try {
      const updated = changeSamagriOrderStatus(selectedOrder, status, role, actor, new Date().toISOString(), why, linkedShipment);
      setOrders(current => current.map(order => order.id === updated.id ? updated : order));
      onAudit(updated.audit.at(-1)!);
      onReasonConsumed();
      onAnnounce(`Synthetic order ${updated.id} is now ${statusLabels[updated.status]}. Payment status was not changed.`);
    } catch (error) {
      onAnnounce(error instanceof Error ? error.message : "Order status change unavailable.");
    }
  };
  const adjustStock = (item: SyntheticInventoryItem, direction: "add" | "remove") => {
    const why = actionReason();
    if (!why) return;
    const quantity = Number(adjustmentDrafts[item.id]);
    try {
      const updated = adjustInventoryStock(item, direction, quantity, role, actor, new Date().toISOString(), why);
      setInventory(current => current.map(currentItem => currentItem.id === updated.id ? updated : currentItem));
      onAudit(updated.audit.at(-1)!);
      setAdjustmentDrafts(current => ({ ...current, [item.id]: "" }));
      onReasonConsumed();
      onAnnounce(`${item.name} stock adjusted. On hand: ${updated.stockOnHand} ${updated.unit}.`);
    } catch (error) {
      onAnnounce(error instanceof Error ? error.message : "Stock adjustment unavailable.");
    }
  };
  const saveThreshold = (item: SyntheticInventoryItem) => {
    const why = actionReason();
    if (!why) return;
    const threshold = Number(thresholdDrafts[item.id]);
    try {
      const updated = setInventoryLowStockThreshold(item, threshold, role, actor, new Date().toISOString(), why);
      setInventory(current => current.map(currentItem => currentItem.id === updated.id ? updated : currentItem));
      onAudit(updated.audit.at(-1)!);
      setThresholdDrafts(current => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
      onReasonConsumed();
      onAnnounce(`${item.name} low-stock threshold updated to ${updated.lowStockThreshold}.`);
    } catch (error) {
      onAnnounce(error instanceof Error ? error.message : "Threshold change unavailable.");
    }
  };

  if (!canViewSamagri) return null;

  return <section className="pujaops-section samagri-workspace" data-testid="samagri-workspace">
    <div className="pujaops-section-heading">
      <div><span className="pujaops-micro">SYNTHETIC · NO LIVE STOCK OR ORDERS</span><h2>Samagri & Inventory</h2></div>
      <span className="pujaops-muted">Role scope: {role}</span>
    </div>
    <div className="samagri-banner" role="note">
      Synthetic rehearsal only. Order payment status is displayed separately and is read-only here. Only successful synthetic payment outcomes can enter fulfilment; pending or failed outcomes cannot proceed. Status changes do not reserve or deduct stock, and no payment provider, live delivery, carrier API, or dispatch integration is connected.
    </div>
    <nav className="samagri-subtabs" aria-label="Samagri workspace">
      <button type="button" className={section === "orders" ? "is-active" : ""} onClick={() => setSection("orders")} data-testid="tab-samagri-orders"><ClipboardList size={15}/> Order queue</button>
      <button type="button" className={section === "inventory" ? "is-active" : ""} onClick={() => setSection("inventory")} data-testid="tab-samagri-inventory"><Boxes size={15}/> Inventory catalogue</button>
    </nav>

    {section === "orders" && <div className="samagri-orders-layout">
      <section className="samagri-order-queue" aria-label="Synthetic Samagri order queue">
        <div className="samagri-panel-heading"><div><span className="pujaops-micro">ORDER STATUS</span><h3>Synthetic order queue</h3></div><span>{orders.length} orders</span></div>
        {orders.map(order => <button type="button" key={order.id} onClick={() => setSelectedOrderId(order.id)} aria-pressed={selectedOrder?.id === order.id} className={`samagri-order-row ${selectedOrder?.id === order.id ? "is-selected" : ""}`} data-testid={`samagri-order-${order.id}`}>
          <span><strong>{order.id}</strong><small>{new Date(order.createdAt).toLocaleDateString()}</small></span>
          <span><b className={`samagri-status samagri-status--${order.status}`}>{statusLabels[order.status]}</b><small>Payment: {order.paymentStatus.replaceAll("-", " ")}</small></span>
        </button>)}
      </section>

      {selectedOrder && <section className="samagri-order-detail" aria-label={`Details for ${selectedOrder.id}`} data-testid="samagri-order-detail">
        <div className="samagri-panel-heading"><div><span className="pujaops-micro">SYNTHETIC ORDER DETAIL</span><h3>{selectedOrder.id}</h3></div><Package size={20}/></div>
        <div className="samagri-status-pair">
          <div><span>Order / fulfilment status</span><strong>{statusLabels[selectedOrder.status]}</strong></div>
          <div><span>Payment status · separate</span><strong>{selectedOrder.paymentStatus.replaceAll("-", " ")}</strong></div>
        </div>
        <div className="samagri-detail-meta"><span>Selected fulfilment</span><strong>{selectedOrder.fulfillmentChoice}</strong></div>
        {selectedOrder.deliveryDestination && <div className="samagri-detail-meta"><span>Mock domestic destination</span><strong>{selectedOrder.deliveryDestination.label}</strong></div>}
        <div className="samagri-detail-meta"><span>Courier shipment status · separate</span><strong>{linkedShipment ? `${linkedShipment.id} · ${linkedShipment.status.replaceAll("-", " ")}` : "No shipment linked"}</strong></div>
        <div className="samagri-detail-meta"><span>Created</span><strong>{new Date(selectedOrder.createdAt).toLocaleString()}</strong></div>
        <h4>Items</h4>
        <ul className="samagri-line-items">
          {selectedOrder.items.map(line => {
            const item = itemsById.get(line.inventoryItemId);
            return <li key={line.inventoryItemId}><span>{item?.name ?? line.inventoryItemId}</span><strong>{line.quantity} {item?.unit ?? "unit(s)"}</strong></li>;
          })}
        </ul>
        <div className="samagri-transition-actions">
          <h4>Next rehearsal status</h4>
          <div>{SAMAGRI_ORDER_TRANSITIONS[selectedOrder.status].map(status => {
            const needsCourierDelivery = selectedOrder.fulfillmentChoice === "Delivered to you" ||
              (selectedOrder.fulfillmentChoice === "Distressed People" && Boolean(selectedOrder.deliveryDestination));
            const shipmentWasDispatched = Boolean(
              linkedShipment?.dispatchRecordedAt &&
              linkedShipment.dispatchTimestamps.length > 0 &&
              ["dispatched", "in-transit", "out-for-delivery", "delivered", "failed-delivery", "retry-scheduled", "returned"].includes(linkedShipment.status),
            );
            const handoverBlocked = status === "handed-to-carrier" && !shipmentWasDispatched;
            const completionBlocked = status === "completed" && needsCourierDelivery && linkedShipment?.status !== "delivered";
            return <button type="button" key={status} disabled={!canManageSamagri || !reason.trim() || (status !== "cancelled" && selectedOrder.paymentStatus !== "successful") || handoverBlocked || completionBlocked} className={`pujaops-button pujaops-button--small ${status === "cancelled" ? "pujaops-button--quiet" : ""}`} onClick={() => saveOrderStatus(status)} data-testid={`samagri-status-${status}`}>
            {status === "cancelled" ? <X size={13}/> : <Check size={13}/>} {transitionLabels[status]}
          </button>;
          })}</div>
          {!SAMAGRI_ORDER_TRANSITIONS[selectedOrder.status].length && <p className="samagri-muted">This synthetic order is at a terminal status.</p>}
        </div>
        <p className="samagri-readonly-note">Internal preparation and packing happen here. The handover label is “Handed to carrier” and is recorded only after the linked synthetic courier shipment is dispatched. Order, payment, and courier shipment statuses remain separate; no carrier API is connected.</p>
        <details className="samagri-audit-details">
          <summary>Order audit history <span>{selectedOrder.audit.length}</span></summary>
          <AuditRows entries={selectedOrder.audit}/>
        </details>
      </section>}
    </div>}

    {section === "inventory" && <div className="samagri-inventory-grid">
      {inventory.map(item => {
        const thresholdValue = Object.prototype.hasOwnProperty.call(thresholdDrafts, item.id)
          ? thresholdDrafts[item.id]
          : String(item.lowStockThreshold);
        const adjustment = adjustmentDrafts[item.id] ?? "";
        const thresholdIsChanged = thresholdValue !== String(item.lowStockThreshold);
        return <article className="samagri-inventory-card" key={item.id} data-testid={`inventory-${item.id}`}>
          <div className="samagri-inventory-heading"><div><span className="pujaops-micro">{item.id}</span><h3>{item.name}</h3></div><span className={`samagri-stock-flag ${isLowStock(item) ? "is-low" : "is-ok"}`}>{isLowStock(item) ? "Low stock" : "In stock"}</span></div>
          <div className="samagri-stock-count"><span>Stock on hand</span><strong>{item.stockOnHand} <small>{item.unit}</small></strong></div>
          <div className="samagri-threshold-control">
            <label htmlFor={`threshold-${item.id}`}>Low-stock threshold</label>
            <div><input id={`threshold-${item.id}`} type="number" min="0" step="1" value={thresholdValue} disabled={!canManageInventory || !reason.trim()} onChange={event => setThresholdDrafts(current => ({ ...current, [item.id]: event.target.value }))} data-testid={`threshold-input-${item.id}`}/><button type="button" className="pujaops-button pujaops-button--small" disabled={!canManageInventory || !reason.trim() || !thresholdIsChanged} onClick={() => saveThreshold(item)} data-testid={`threshold-save-${item.id}`}>Save</button></div>
          </div>
          <div className="samagri-adjust-control">
            <label htmlFor={`adjustment-${item.id}`}>Whole units to adjust</label>
            <input id={`adjustment-${item.id}`} type="number" min="1" step="1" value={adjustment} disabled={!canManageInventory || !reason.trim()} onChange={event => setAdjustmentDrafts(current => ({ ...current, [item.id]: event.target.value }))} placeholder="Enter quantity" data-testid={`adjustment-input-${item.id}`}/>
            <div>
              <button type="button" className="pujaops-button pujaops-button--small" disabled={!canManageInventory || !reason.trim() || !Number.isSafeInteger(Number(adjustment)) || Number(adjustment) <= 0} onClick={() => adjustStock(item, "add")} data-testid={`stock-add-${item.id}`}><Plus size={13}/> Add stock</button>
              <button type="button" className="pujaops-button pujaops-button--small pujaops-button--quiet" disabled={!canManageInventory || !reason.trim() || !Number.isSafeInteger(Number(adjustment)) || Number(adjustment) <= 0 || Number(adjustment) > item.stockOnHand} onClick={() => adjustStock(item, "remove")} data-testid={`stock-remove-${item.id}`}><X size={13}/> Remove stock</button>
            </div>
          </div>
          <details className="samagri-audit-details">
            <summary>Item audit history <span>{item.audit.length}</span></summary>
            <AuditRows entries={item.audit}/>
          </details>
        </article>;
      })}
    </div>}
    <p className="samagri-footer-note">Only synthetic records are available. Samagri order status does not automatically change payment status or inventory; no real stock is reserved, consumed, or replenished.</p>
  </section>;
}

export default SamagriInventoryWorkspace;
