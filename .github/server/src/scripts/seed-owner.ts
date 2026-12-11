import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import UserModel from "../modules/users/user.model";

async function main() {
  const { MONGODB_URI, SEED_OWNER_NAME, SEED_OWNER_EMAIL, SEED_OWNER_PHONE, SEED_OWNER_PASSWORD } = process.env;
  if (!MONGODB_URI || !SEED_OWNER_NAME || !SEED_OWNER_EMAIL || !SEED_OWNER_PHONE || !SEED_OWNER_PASSWORD) {
    throw new Error("Thiếu MONGODB_URI hoặc một trong các biến SEED_OWNER_*");
  }
  if (SEED_OWNER_PASSWORD.length < 8) throw new Error("SEED_OWNER_PASSWORD phải có ít nhất 8 ký tự");

  await mongoose.connect(MONGODB_URI);
  const email = SEED_OWNER_EMAIL.toLowerCase().trim();
  const existing = await UserModel.findOne({ email });
  if (existing) {
    console.log(`Owner đã tồn tại: ${email}`);
    return;
  }
  const passwordHash = await bcrypt.hash(SEED_OWNER_PASSWORD, Number(process.env.BCRYPT_SALT_ROUNDS ?? 12));
  await UserModel.create({
    fullName: SEED_OWNER_NAME,
    email,
    phone: SEED_OWNER_PHONE,
    passwordHash,
    role: "OWNER",
    isActive: true,
    mustChangePassword: false
  });
  console.log(`Đã tạo Owner: ${email}`);
}

main()
  .catch((error) => {
    console.error("Seed Owner thất bại:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
