import { Router } from "express";
import Food from "../models/Food";

const router = Router();

const DEFAULT_FOOD_IMAGE_RE =
  /res\.cloudinary\.com\/demo\/image\/upload\/.*\/samples\/food\/spices\.jpg/i;

function normalizeFoodImageUrl(value?: unknown): string {
  if (typeof value !== "string") return "";

  let url = value.trim().replace(/^['"]|['"]$/g, "");
  if (!url) return "";

  if (url.startsWith("//")) url = `https:${url}`;
  else if (/^res\.cloudinary\.com\//i.test(url)) url = `https://${url}`;

  if (/^http:\/\/res\.cloudinary\.com\//i.test(url)) {
    url = url.replace(/^http:\/\//i, "https://");
  }

  if (!/^https?:\/\//i.test(url)) return "";
  if (DEFAULT_FOOD_IMAGE_RE.test(url)) return "";

  return url;
}

function serializeFood(item: any) {
  return {
    ...item,
    image_url: normalizeFoodImageUrl(item.image_url),
  };
}

// GET / — list (query: suitable_meal, goal_suitability, category, limit, page)
router.get("/", async (req, res, next) => {
  try {
    const {
      suitable_meal,
      goal_suitability,
      category,
      name,
      limit = 20,
      page = 1,
    } = req.query;
    const filter: Record<string, any> = {};
    if (suitable_meal) filter.suitable_meal = { $in: [String(suitable_meal)] };
    if (goal_suitability)
      filter.goal_suitability = { $in: [String(goal_suitability)] };
    if (category)
      filter.category = { $regex: new RegExp(String(category), "i") };
    if (name) filter.name = { $regex: new RegExp(String(name), "i") };

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Food.find(filter).skip(skip).limit(Number(limit)).sort({ name: 1 }).lean(),
      Food.countDocuments(filter),
    ]);
    res.json({ items: items.map(serializeFood), total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
});

// GET /:id — detail
router.get("/:id", async (req, res, next) => {
  try {
    const item = await Food.findById(req.params.id).lean();
    if (!item) return res.status(404).json({ error: "Food not found" });
    res.json(serializeFood(item));
  } catch (err) {
    next(err);
  }
});

export default router;
