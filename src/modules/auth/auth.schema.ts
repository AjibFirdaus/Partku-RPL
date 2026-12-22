import { z } from "zod";

// Batas panjang mencegah kiriman besar; bcrypt hanya memakai 72 byte pertama password.
export const skemaLogin = z.object({
  username: z.string().trim().min(1).max(60),
  password: z.string().min(1).max(200),
});
