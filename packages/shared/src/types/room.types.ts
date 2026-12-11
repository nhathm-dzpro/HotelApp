export interface Room {
  id: number;
  hotelId: number;
  name: string;
  description?: string | null;
  pricePerNight: number;
  capacity: number;
  bedType: string;
  sizeSqm?: number | null;
  totalRooms: number;
  imageUrl?: string | null;
  amenities: string[];
  isAvailable: boolean;
}
