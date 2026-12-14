import axios from 'axios';
import { create } from 'zustand';
import { ApiResponse, PaymentMethodDTO } from '@hotel-booking/shared';
import { paymentMethodService } from '../services/paymentMethod.service';

function extractErr(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiResponse>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

interface PaymentMethodState {
  methods: PaymentMethodDTO[];
  isLoading: boolean;
  fetchMethods: () => Promise<PaymentMethodDTO[]>;
  setDefaultMethod: (id: number) => Promise<void>;
  removeMethod: (id: number) => Promise<void>;
  addMethodLocal: (method: PaymentMethodDTO) => void;
}

export const usePaymentMethodStore = create<PaymentMethodState>((set) => ({
  methods: [],
  isLoading: false,

  fetchMethods: async () => {
    set({ isLoading: true });
    try {
      const methods = await paymentMethodService.getPaymentMethods();
      set({ methods, isLoading: false });
      return methods;
    } catch {
      set({ isLoading: false });
      return [];
    }
  },

  setDefaultMethod: async (id: number) => {
    try {
      await paymentMethodService.setDefault(id);
      set((state) => ({
        methods: state.methods.map((m) => ({ ...m, isDefault: m.id === id })),
      }));
    } catch (error) {
      throw new Error(extractErr(error, 'Không thể đặt làm phương thức mặc định'));
    }
  },

  removeMethod: async (id: number) => {
    try {
      await paymentMethodService.removePaymentMethod(id);
      const refreshed = await paymentMethodService.getPaymentMethods();
      set({ methods: refreshed });
    } catch (error) {
      throw new Error(extractErr(error, 'Không thể hủy liên kết tài khoản'));
    }
  },

  addMethodLocal: (method: PaymentMethodDTO) => {
    set((state) => ({
      methods: method.isDefault
        ? [method, ...state.methods.map((m) => ({ ...m, isDefault: false }))]
        : [method, ...state.methods],
    }));
  },
}));
