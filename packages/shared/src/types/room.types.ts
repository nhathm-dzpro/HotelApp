export interface RoomImage {
  id: number;
  roomId: number;
  imageUrl: string;
}

export interface Room {
  id: number;
  hotelId: number;
  roomType: string;
  price: number;
  supportsHourly: boolean;
  hourlyPrice?: number | null;
  capacity: number;
  quantity: number;
  images: RoomImage[];
}

export interface BookedSlot {
  checkIn: string;
  checkOut: string;
}
