export interface Order { id: string; customerId: string; lines: LineItem[]; total: number; }
export interface LineItem { id: string; sku: string; qty: number; unitPrice: number; }
export interface Customer { id: string; email: string; tier: 'bronze' | 'silver' | 'gold' | 'platinum'; }
export interface Address { country: string; postalCode: string; city: string; street: string; }
