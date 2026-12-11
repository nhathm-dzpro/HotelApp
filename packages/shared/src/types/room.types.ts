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
  capacity: number;
  quantity: number;
  images: RoomImage[];
}
