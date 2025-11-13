export interface Accessory {
  name: string;
  searchTerm: string;
}

export interface IdentifiedProduct {
  productName: string;
  category: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  dateAdded: string; // ISO String
  imageUrl: string; // From the uploaded image preview
}


export interface ImageFile {
  base64: string;
  mimeType: string;
  previewUrl: string;
}

export type SearchType = 'Accessories' | 'Replenishables';

// A more generic product type for display purposes
export interface DisplayProduct {
  name: string;
  imageUrl: string;
}
