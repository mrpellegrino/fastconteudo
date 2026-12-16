export const authPolicy = {
  admin: { methods: ['POST'], access: 'admin' },
} as const;
