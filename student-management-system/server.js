const dotenv = require("dotenv");
dotenv.config();

const connectDB = require("./config/db");
const app = require("./app");
const migrateOldAdmins = require("./utils/migrate");
const User = require("./models/User");

// Secret ke baghair ya kamzor secret ke saath server start nahi hoga
const secret = process.env.JWT_SECRET || "";
if (secret.length < 24 || secret.startsWith("replace_this")) {
  console.error("JWT_SECRET .env mein set karein (kam az kam 24 characters, random).");
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

connectDB()
  .then(async () => {
    await migrateOldAdmins();
    const admin = await User.findOne({ role: "admin" });
    if (!admin) console.log("\nAbhi koi admin nahi hai. Website kholein aur admin account banayein.\n");
    else if (!admin.email) console.log("\nMain admin ki email set nahi hai. Chalayein:  npm run admin\n");
    app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error("Unable to start server:", error.message);
    process.exit(1);
  });
