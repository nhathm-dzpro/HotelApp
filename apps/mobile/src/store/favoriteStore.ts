import { create } from 'zustand';
import { Hotel } from '@hotel-booking/shared';
import { favoriteService } from '../services/favorite.service';

interface FavoriteState {
  favoriteHotels: Hotel[];
  favoriteMap: Record<number, boolean>;
  isLoading: boolean;
  fetchFavorites: () => Promise<void>;
  toggleFavorite: (hotelId: number) => Promise<boolean>;
  clearFavorites: () => void;
}

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
  favoriteHotels: [],
  favoriteMap: {},
  isLoading: false,

  fetchFavorites: async () => {
    set({ isLoading: true });
    try {
      const hotels = await favoriteService.getFavorites();
      const map: Record<number, boolean> = {};
      for (const h of hotels) {
        map[h.id] = true;
      }
      set({ favoriteHotels: hotels, favoriteMap: map, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  toggleFavorite: async (hotelId: number) => {
    const prevMap = get().favoriteMap;
    const prevHotels = get().favoriteHotels;
    const optimisticNext = !prevMap[hotelId];

    // Optimistic update for instant heart feedback
    set({
      favoriteMap: { ...prevMap, [hotelId]: optimisticNext },
      favoriteHotels: optimisticNext
        ? prevHotels
        : prevHotels.filter((h) => h.id !== hotelId),
    });

    try {
      const { isFavorite } = await favoriteService.toggleFavorite(hotelId);
      set((state) => ({
        favoriteMap: { ...state.favoriteMap, [hotelId]: isFavorite },
        favoriteHotels: isFavorite
          ? state.favoriteHotels
          : state.favoriteHotels.filter((h) => h.id !== hotelId),
      }));
      if (isFavorite) {
        void get().fetchFavorites();
      }
      return isFavorite;
    } catch (error) {
      // Rollback on failure
      set({ favoriteMap: prevMap, favoriteHotels: prevHotels });
      throw error;
    }
  },

  clearFavorites: () => {
    set({ favoriteHotels: [], favoriteMap: {} });
  },
}));
