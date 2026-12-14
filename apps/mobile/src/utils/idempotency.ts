/**
 * Sinh UUID v4 dùng làm Idempotency-Key cho mỗi lượt bấm thanh toán
 * để chống gửi trùng request và trừ tiền 2 lần khi mạng chậm/lag.
 */
export function generateIdempotencyKey(prefix = 'pay'): string {
  const randomHex = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  };

  const uuid = `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${(
    8 + Math.floor(Math.random() * 4)
  ).toString(16)}${randomHex(3)}-${randomHex(12)}`;

  return `${prefix}_${uuid}`;
}
