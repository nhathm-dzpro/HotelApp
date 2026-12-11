import { useCallback, useEffect, useState } from 'react';
import { CONFIG } from '../constants/config';
import { healthService } from '../services/health.service';

export type HealthState = 'checking' | 'connected' | 'error';

export function useHealthCheck() {
  const [status, setStatus] = useState<HealthState>('checking');
  const [detail, setDetail] = useState<string>('Đang kiểm tra kết nối máy chủ...');

  const check = useCallback(async () => {
    setStatus('checking');
    setDetail('Đang kiểm tra kết nối máy chủ...');
    try {
      const data = await healthService.checkHealth();
      setStatus('connected');
      setDetail(`API hoạt động • MySQL: ${data.database}`);
    } catch (err) {
      setStatus('error');
      const message = err instanceof Error ? err.message : 'Không thể kết nối máy chủ';
      setDetail(message);
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  return {
    status,
    detail,
    apiUrl: CONFIG.API_URL,
    retry: check,
  };
}
