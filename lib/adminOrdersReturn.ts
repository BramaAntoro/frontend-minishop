const storageKey = process.env.NEXT_PUBLIC_ORDERS_RETURN_STORAGE_KEY;

if (!storageKey) {
  throw new Error('NEXT_PUBLIC_ORDERS_RETURN_STORAGE_KEY belum dikonfigurasi.');
}

export const ORDERS_RETURN_STORAGE_KEY = storageKey;
