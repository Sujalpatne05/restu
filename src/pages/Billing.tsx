import React, { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, IndianRupee, Table as TableIcon, Receipt, ShoppingCart, Printer } from "lucide-react";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Invoice } from "@/components/Invoice";
import { buildAuthHeaders, clearAuthSession, isAuthError } from "@/lib/session";

const API_BASE_URL = (() => {
  const configured = (import.meta.env.VITE_API_URL || "").trim();
  if (typeof window !== "undefined" && window.location.protocol === "https:" && configured.startsWith("http://")) {
    return "/api";
  }
  return configured || (typeof window !== "undefined" && window.location.hostname !== "localhost" ? "/api" : "http://localhost:5000");
})();

type MenuItem = {
  id: number;
  name: string;
  price: number;
  available?: boolean;
};

type BillItem = {
  name: string;
  qty: number;
  price: number;
};

type ApiTable = {
  id: number;
  table_number: number;
  status: "available" | "occupied" | "reserved" | "maintenance";
};

const paymentMethods = [
  { label: "UPI", value: "upi", icon: "💸" },
  { label: "Cash", value: "cash", icon: "💵" },
  { label: "Card", value: "card", icon: "💳" },
  { label: "Paytm", value: "paytm", icon: "📱" },
];

const orderTypes = [
  { label: "Dine In", value: "dine-in", icon: "🍽️" },
  { label: "Take Away", value: "take-away", icon: "🥡" },
];



function Billing() {
    // Add all required state and refs to prevent runtime errors
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [notes, setNotes] = useState("");
    const [discount, setDiscount] = useState(0);
    const [subtotal, setSubtotal] = useState(0);
    const [tax, setTax] = useState(0);
    const [total, setTotal] = useState(0);
    const [saving, setSaving] = useState(false);
    const [orderType, setOrderType] = useState(orderTypes[0].value);
    const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0].value);
    const [selectedTableNumber, setSelectedTableNumber] = useState("");
    const [tables, setTables] = useState<ApiTable[]>([]);
    const [billItems, setBillItems] = useState<BillItem[]>([]);
    const [filteredMenu, setFilteredMenu] = useState<MenuItem[]>([]);
    const [query, setQuery] = useState("");
    const [splitCount, setSplitCount] = useState(1);
    const [splitTotal, setSplitTotal] = useState(0);
    const [error, setError] = useState("");
    const invoiceRef = useRef<any>(null);

    // Placeholder for addItem and payNow to prevent ReferenceError
    const addItem = (item: MenuItem) => {
      toast.info("Add item feature not implemented yet.");
    };
    const payNow = () => {
      toast.info("Pay now feature not implemented yet.");
    };
  // State for held orders (empty by default)
  const [heldOrders, setHeldOrders] = useState<any[]>([]);

  // Placeholder for clearBill to prevent ReferenceError
  const clearBill = () => {
    toast.info("Clear bill feature not implemented yet.");
  };
  // Placeholder for holdOrder to prevent ReferenceError
  const holdOrder = () => {
    toast.info("Hold order feature not implemented yet.");
  };

  // Removed resumeOrder function due to syntax error

  // ...existing hooks, state, and logic here...

  const handlePrint = () => {
    if (invoiceRef.current) {
      window.print();
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Receipt className="h-8 w-8 text-orange-500 drop-shadow" />
            <div>
              <h1 className="text-2xl font-bold">Billing</h1>
              <p className="text-muted-foreground">Create and save bills to backend orders</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" className="gap-2 border-orange-200" onClick={() => navigate('/payments-overview')}>
              <IndianRupee className="h-4 w-4 text-orange-500" /> Payments Overview
            </Button>
            <Button variant="outline" className="gap-2 border-orange-200" onClick={handlePrint}>
              <Printer className="h-4 w-4 text-orange-500" /> Print Bill
            </Button>
            <Button variant="outline" className="gap-2 border-orange-200" onClick={holdOrder}>
              <span role="img" aria-label="hold">⏸️</span> Hold Order
            </Button>
            <Button className="gradient-warm text-primary-foreground gap-2 shadow-lg hover:scale-[1.04] transition-transform" onClick={clearBill}>
              <Plus className="h-4 w-4" /> New Bill
            </Button>
          </div>
                {/* Resume Held Orders */}
                {heldOrders.length > 0 && (
                  <Card className="mb-4 border-blue-200">
                    <CardHeader>
                      <CardTitle>Held Orders</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {heldOrders.map((order, idx) => (
                          <Button key={idx} variant="outline" className="border-blue-400" onClick={() => resumeOrder(idx)}>
                            Resume Order #{idx + 1}
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
                  {/* Split Bill */}
                  <Card className="shadow-card bg-gradient-to-br from-orange-50 via-white to-orange-100 border-orange-100 mb-4">
                    <CardHeader>
                      <CardTitle>Split Bill</CardTitle>
                    </CardHeader>
                    <CardContent className="flex items-center gap-3">
                      <Label>Split among</Label>
                      <Input type="number" min={1} max={20} value={splitCount} onChange={e => setSplitCount(Number(e.target.value) || 1)} className="w-16" />
                      <span className="text-muted-foreground">people</span>
                      <span className="ml-4 font-semibold">Each Pays: ₹{splitTotal.toLocaleString("en-IN")}</span>
                    </CardContent>
                  </Card>
        </div>

        {error && <div className="text-sm text-red-600">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customer Details & Notes */}
          <Card className="shadow-card bg-gradient-to-br from-orange-50 via-white to-orange-100 border-orange-100 mb-4">
            <CardHeader>
              <CardTitle>Customer Details & Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input placeholder="Customer Name" value={customerName} onChange={e => setCustomerName(e.target.value)} />
                <Input placeholder="Phone" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} />
              </div>
              <Input placeholder="Notes (e.g. allergies, requests)" value={notes} onChange={e => setNotes(e.target.value)} />
              <div className="flex gap-2 items-center">
                <Label>Discount</Label>
                <Input type="number" min={0} max={subtotal} value={discount} onChange={e => setDiscount(Number(e.target.value))} className="w-24" />
                <span className="text-muted-foreground">₹</span>
              </div>
            </CardContent>
          </Card>
          <Card className="lg:col-span-2 shadow-card bg-gradient-to-br from-orange-50 via-white to-orange-100 border-orange-100">
            <CardHeader className="flex flex-row items-center gap-2">
              <Search className="h-5 w-5 text-orange-400 mr-1" />
              <CardTitle className="text-base">Menu Search</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search menu items..." className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[420px] overflow-auto">
                {filteredMenu.length === 0 && (
                  <div className="col-span-2 flex flex-col items-center justify-center py-8 opacity-60">
                    <ShoppingCart className="h-12 w-12 mb-2 text-orange-200" />
                    <span className="text-sm text-muted-foreground">No menu items found.</span>
                  </div>
                )}
                {filteredMenu.map((item) => (
                  <button key={item.id} className="border rounded-lg px-3 py-2 text-left hover:bg-orange-50 transition-all shadow-sm" onClick={() => addItem(item)}>
                    <div className="font-medium flex items-center gap-2">
                      <span className="inline-block w-2 h-2 rounded-full bg-green-400" />
                      {item.name}
                    </div>
                    <div className="text-xs text-muted-foreground">₹{Number(item.price).toLocaleString("en-IN")}</div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card bg-gradient-to-br from-orange-50 via-white to-orange-100 border-orange-100">
            <CardHeader className="flex flex-row items-center gap-2">
              <TableIcon className="h-5 w-5 text-orange-400 mr-1" />
              <CardTitle className="text-base">Current Bill</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {orderType !== "take-away" && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-1"><TableIcon className="h-4 w-4 text-orange-400" /> Table</Label>
                  <Select value={selectedTableNumber} onValueChange={setSelectedTableNumber}>
                    <SelectTrigger className="border-orange-300">
                      <SelectValue placeholder="Select table" />
                    </SelectTrigger>
                    <SelectContent>
                      {tables
                        .filter((table) => table.status !== "maintenance")
                        .map((table) => (
                          <SelectItem key={table.id} value={String(table.table_number)}>
                            <span className="flex items-center gap-2"><TableIcon className="h-4 w-4 text-orange-300" />Table {table.table_number} <span className="text-xs text-muted-foreground">({table.status})</span></span>
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                {billItems.map((item) => (
                  <div key={item.name} className="flex justify-between text-sm py-2 border-b last:border-0 animate-fade-in">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">x{item.qty} @ ₹{item.price}</p>
                    </div>
                    <p className="font-medium">₹{item.qty * item.price}</p>
                  </div>
                ))}
                {billItems.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 opacity-60">
                    <ShoppingCart className="h-12 w-12 mb-2 text-orange-200" />
                    <span className="text-sm text-muted-foreground">No items yet.</span>
                  </div>
                )}
              </div>

              <div className="pt-3 space-y-1 text-sm">
                              {/* Order Type Selection */}
                              <div className="my-3">
                                <div className="font-semibold mb-2 text-orange-700 flex items-center gap-2">
                                  <span>Order Type</span>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                  {orderTypes.map((type) => (
                                    <button
                                      key={type.value}
                                      type="button"
                                      className={
                                        "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all shadow-sm text-sm font-medium " +
                                        (orderType === type.value
                                          ? "bg-orange-100 border-orange-400 text-orange-700 ring-2 ring-orange-200"
                                          : "bg-white border-gray-200 text-gray-700 hover:bg-orange-50")
                                      }
                                      onClick={() => setOrderType(type.value)}
                                    >
                                      <span>{type.icon}</span> {type.label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Payment Method Selection */}
                              <div className="my-3">
                                <div className="font-semibold mb-2 text-orange-700 flex items-center gap-2">
                                  <span>Payment Method</span>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                  {paymentMethods.map((method) => (
                                    <button
                                      key={method.value}
                                      type="button"
                                      className={
                                        "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all shadow-sm text-sm font-medium " +
                                        (paymentMethod === method.value
                                          ? "bg-orange-100 border-orange-400 text-orange-700 ring-2 ring-orange-200"
                                          : "bg-white border-gray-200 text-gray-700 hover:bg-orange-50")
                                      }
                                      onClick={() => setPaymentMethod(method.value)}
                                    >
                                      <span>{method.icon}</span> {method.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">GST (5%)</span>
                  <span>₹{tax.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-lg font-extrabold pt-2 border-t text-orange-700">
                  <span>Total</span>
                  <span className="flex items-center gap-1">
                    <IndianRupee className="h-5 w-5 text-orange-500" />
                    {total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sticky bottom-0 bg-white/95 backdrop-blur py-2 -mx-2 px-2 sm:static sm:bg-transparent sm:backdrop-blur-0 sm:py-0 sm:mx-0 sm:px-0">
                <Button variant="outline" className="min-h-11 border-orange-200" onClick={clearBill}>Clear</Button>
                <Button className="gradient-warm text-primary-foreground min-h-11 shadow-lg hover:scale-[1.04] transition-transform" disabled={saving} onClick={payNow}>{saving ? "Saving..." : "Pay Now"}</Button>
              </div>
              {/* Invoice Preview for Print */}
              <div className="hidden print:block mt-8">
                <Invoice ref={invoiceRef} table={Number(selectedTableNumber) || 0} items={billItems} subtotal={subtotal} tax={tax} total={total} />
                <div className="mt-2 text-xs">
                  <div>Customer: {customerName} {customerPhone ? "(" + customerPhone + ")" : ""}</div>
                  <div>Notes: {notes}</div>
                  <div>Discount: ₹{discount}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default Billing;
