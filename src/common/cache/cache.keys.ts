export const cacheKeys = {
  featuredProducts: 'products:featured',
  newArrivals: 'products:new-arrivals',
  orderSummary: (orderId: string) => `orders:${orderId}:summary`,
};
