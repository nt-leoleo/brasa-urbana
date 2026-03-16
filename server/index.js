import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";

dotenv.config();

const app = express();
const startedAt = new Date();

const PORT = Number(process.env.API_PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const DATABASE_URL = process.env.DATABASE_URL;
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-this-now";

if (!DATABASE_URL) {
  console.error("[api] Missing DATABASE_URL in environment variables.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl:
    process.env.PG_SSL === "true"
      ? {
          rejectUnauthorized: false,
        }
      : false,
});

const defaultMenu = [
  {
    id: "entrada-tartar",
    name: "Tartar de atun",
    description: "Atun fresco, aguacate, ponzu y semillas de sesamo.",
    price: "$18",
    group: "comida",
    category: "entradas",
    isAlcoholic: false,
  },
  {
    id: "entrada-burrata",
    name: "Burrata asada",
    description: "Tomate rostizado, pesto de albahaca y pan de masa madre.",
    price: "$16",
    group: "comida",
    category: "entradas",
    isAlcoholic: false,
  },
  {
    id: "fuerte-ribeye",
    name: "Ribeye ahumado",
    description: "Coccion lenta, mantequilla de hierbas y vegetales al carbon.",
    price: "$28",
    group: "comida",
    category: "principales",
    isAlcoholic: false,
  },
  {
    id: "fuerte-risotto",
    name: "Risotto de hongos",
    description: "Arroz cremoso, setas tostadas y parmesano curado.",
    price: "$22",
    group: "comida",
    category: "principales",
    isAlcoholic: false,
  },
  {
    id: "fuerte-pulpo",
    name: "Pulpo a la brasa",
    description: "Textura crujiente, pure rustico y aceite de chile ahumado.",
    price: "$26",
    group: "comida",
    category: "principales",
    isAlcoholic: false,
  },
  {
    id: "postre-flan",
    name: "Flan de vainilla",
    description: "Caramelo salado y crema batida de la casa.",
    price: "$9",
    group: "comida",
    category: "postres",
    isAlcoholic: false,
  },
  {
    id: "postre-choco",
    name: "Mousse de chocolate",
    description: "Cacao 70%, crumble de avellana y sal marina.",
    price: "$10",
    group: "comida",
    category: "postres",
    isAlcoholic: false,
  },
  {
    id: "sin-limonada",
    name: "Limonada de frutos rojos",
    description: "Limon fresco, frutos rojos y agua mineral.",
    price: "$6",
    group: "bebida",
    category: "sin-alcohol",
    isAlcoholic: false,
  },
  {
    id: "sin-coldbrew",
    name: "Cold brew tonica",
    description: "Cafe de especialidad, tonica y piel de naranja.",
    price: "$7",
    group: "bebida",
    category: "sin-alcohol",
    isAlcoholic: false,
  },
  {
    id: "coctel-negroni",
    name: "Negroni de autor",
    description: "Gin, bitter artesanal, vermut rojo y piel citrica.",
    price: "$12",
    group: "bebida",
    category: "cocteles",
    isAlcoholic: true,
  },
  {
    id: "coctel-spritz",
    name: "Spritz tropical",
    description: "Espumante, aperitivo y cordiales de maracuya.",
    price: "$11",
    group: "bebida",
    category: "cocteles",
    isAlcoholic: true,
  },
  {
    id: "vino-copa",
    name: "Vino tinto por copa",
    description: "Blend de altura, notas de frutos negros y especias.",
    price: "$10",
    group: "bebida",
    category: "vinos",
    isAlcoholic: true,
  },
  {
    id: "cerveza-ipa",
    name: "IPA artesanal",
    description: "Lupulo citrico y amargor medio.",
    price: "$8",
    group: "bebida",
    category: "cervezas",
    isAlcoholic: true,
  },
];

const allowedOrigins = FRONTEND_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
  })
);
app.use(express.json());

function signToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: "12h" }
  );
}

async function runMigrations() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price TEXT NOT NULL,
      group_type TEXT NOT NULL DEFAULT 'comida',
      category TEXT NOT NULL DEFAULT 'principales',
      is_alcoholic BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE menu_items
      ADD COLUMN IF NOT EXISTS group_type TEXT NOT NULL DEFAULT 'comida',
      ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'principales',
      ADD COLUMN IF NOT EXISTS is_alcoholic BOOLEAN NOT NULL DEFAULT false;
  `);
}

async function seedAdminUser() {
  const existing = await pool.query(
    "SELECT id FROM users WHERE username = $1 LIMIT 1",
    [ADMIN_USER]
  );

  if (existing.rowCount) return;

  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);

  await pool.query(
    `INSERT INTO users (id, username, password_hash, role)
     VALUES ($1, $2, $3, 'admin')`,
    [randomUUID(), ADMIN_USER, hash]
  );

  console.log("[auth] Admin seeded.");
  console.log(`[auth] user: ${ADMIN_USER}`);
  console.log(`[auth] password: ${ADMIN_PASSWORD}`);
}

async function seedMenu() {
  const result = await pool.query("SELECT COUNT(*)::int AS count FROM menu_items");
  if (result.rows[0].count > 0) return;

  for (const item of defaultMenu) {
    await pool.query(
      `INSERT INTO menu_items (id, name, description, price, group_type, category, is_alcoholic)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        item.id,
        item.name,
        item.description,
        item.price,
        item.group,
        item.category,
        item.isAlcoholic,
      ]
    );
  }
}

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No autenticado" });
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ message: "Token invalido o expirado" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "No autorizado" });
  }

  return next();
}

function validateDish(body) {
  const name = String(body?.name || "").trim();
  const description = String(body?.description || "").trim();
  const price = String(body?.price || "").trim();
  const group = String(body?.group || "").trim();
  const category = String(body?.category || "").trim();
  const isAlcoholic = Boolean(body?.isAlcoholic);

  if (!name || !description || !price || !group || !category) {
    return {
      error:
        "Nombre, descripcion, precio, grupo y categoria son obligatorios",
    };
  }

  if (!["comida", "bebida"].includes(group)) {
    return { error: "Grupo invalido" };
  }

  return {
    value: {
      name,
      description,
      price,
      group,
      category,
      isAlcoholic: group === "bebida" ? isAlcoholic : false,
    },
  };
}

app.get("/api/health", async (_req, res) => {
  const dbNow = await pool.query("SELECT NOW() as now");
  res.json({
    ok: true,
    uptimeSeconds: Math.round((Date.now() - startedAt.getTime()) / 1000),
    dbTime: dbNow.rows[0].now,
  });
});

app.post("/api/auth/login", async (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (!username || !password) {
    return res.status(400).json({ message: "Usuario y clave son obligatorios" });
  }

  const result = await pool.query(
    "SELECT id, username, password_hash, role FROM users WHERE username = $1 LIMIT 1",
    [username]
  );

  if (!result.rowCount) {
    return res.status(401).json({ message: "Credenciales invalidas" });
  }

  const user = result.rows[0];
  const isValidPassword = await bcrypt.compare(password, user.password_hash);

  if (!isValidPassword) {
    return res.status(401).json({ message: "Credenciales invalidas" });
  }

  const token = signToken(user);

  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
    },
  });
});

app.get("/api/auth/me", authMiddleware, async (req, res) => {
  const result = await pool.query(
    "SELECT id, username, role FROM users WHERE id = $1 LIMIT 1",
    [req.user.sub]
  );

  if (!result.rowCount) {
    return res.status(401).json({ message: "Sesion invalida" });
  }

  return res.json({ user: result.rows[0] });
});

app.get("/api/menu", async (_req, res) => {
  const result = await pool.query(
    `SELECT id, name, description, price,
            group_type AS "group",
            category,
            is_alcoholic AS "isAlcoholic"
     FROM menu_items
     ORDER BY group_type ASC, category ASC, created_at ASC`
  );

  return res.json({ items: result.rows });
});

app.post("/api/menu", authMiddleware, requireAdmin, async (req, res) => {
  const validated = validateDish(req.body);
  if (validated.error) {
    return res.status(400).json({ message: validated.error });
  }

  const id = randomUUID();

  await pool.query(
    `INSERT INTO menu_items (id, name, description, price, group_type, category, is_alcoholic)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      validated.value.name,
      validated.value.description,
      validated.value.price,
      validated.value.group,
      validated.value.category,
      validated.value.isAlcoholic,
    ]
  );

  return res.status(201).json({ item: { id, ...validated.value } });
});

app.put("/api/menu/:id", authMiddleware, requireAdmin, async (req, res) => {
  const validated = validateDish(req.body);
  if (validated.error) {
    return res.status(400).json({ message: validated.error });
  }

  const result = await pool.query(
    `UPDATE menu_items
     SET name = $1,
         description = $2,
         price = $3,
         group_type = $4,
         category = $5,
         is_alcoholic = $6,
         updated_at = NOW()
     WHERE id = $7
     RETURNING id, name, description, price,
               group_type AS "group",
               category,
               is_alcoholic AS "isAlcoholic"`,
    [
      validated.value.name,
      validated.value.description,
      validated.value.price,
      validated.value.group,
      validated.value.category,
      validated.value.isAlcoholic,
      req.params.id,
    ]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Articulo no encontrado" });
  }

  return res.json({ item: result.rows[0] });
});

app.delete("/api/menu/:id", authMiddleware, requireAdmin, async (req, res) => {
  const result = await pool.query("DELETE FROM menu_items WHERE id = $1", [
    req.params.id,
  ]);

  if (!result.rowCount) {
    return res.status(404).json({ message: "Articulo no encontrado" });
  }

  return res.status(204).send();
});

app.use((err, _req, res, _next) => {
  console.error(err);

  if (String(err.message || "").includes("CORS")) {
    return res.status(403).json({ message: "Origen no permitido" });
  }

  return res.status(500).json({ message: "Error interno del servidor" });
});

async function bootstrap() {
  await runMigrations();
  await seedAdminUser();
  await seedMenu();

  app.listen(PORT, () => {
    console.log(`[api] running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error("[api] failed to boot", error);
  process.exit(1);
});

process.on("SIGINT", async () => {
  await pool.end();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await pool.end();
  process.exit(0);
});
