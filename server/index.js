import express from "express";
import helmet from "helmet";
import multer from "multer";
import "dotenv/config";

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// AI food recognition. The API key stays on the server and is never shipped to the phone.
app.post("/api/scan", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Choose a food photo first." });
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: "AI scanning is not configured yet. Add OPENAI_API_KEY on the server." });

    const mime = req.file.mimetype || "image/jpeg";
    const base64 = req.file.buffer.toString("base64");
    const prompt = `Identify visible foods in this meal photo. Estimate plausible portions, but clearly state uncertainty.
Return ONLY JSON with this schema:
{"items":[{"name":"food name","portion":"estimated portion","grams":150,"calories":250,"protein_g":12,"carbs_g":30,"fat_g":8,"fiber_g":4,"confidence":"medium","notes":"brief uncertainty"}],"meal_note":"brief neutral note"}
Nutrition values are estimates, not medical advice. Do not infer hidden ingredients. If unsure, say so.`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: [{ role: "user", content: [
          { type: "input_text", text: prompt },
          { type: "input_image", image_url: `data:${mime};base64,${base64}` }
        ]}],
        max_output_tokens: 1200
      })
    });
    if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
    const data = await response.json();
    const output = (data.output || []).flatMap(x => x.content || []).find(x => x.type === "output_text")?.text || "";
    const cleaned = output.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const parsed = JSON.parse(cleaned);
    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "The scan could not be completed. Try a clearer photo or enter the meal manually." });
  }
});

// Search the USDA FoodData Central database for a food item.
app.get("/api/food-search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) return res.status(400).json({ error: "Enter a food name." });
    if (!process.env.USDA_API_KEY) return res.status(503).json({ error: "Add USDA_API_KEY on the server to enable database search." });
    const r = await fetch("https://api.nal.usda.gov/fdc/v1/foods/search?api_key=" + encodeURIComponent(process.env.USDA_API_KEY), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: q, pageSize: 6, dataType: ["Foundation", "SR Legacy"] })
    });
    if (!r.ok) throw new Error("USDA search failed");
    const d = await r.json();
    res.json((d.foods || []).map(f => ({
      id: f.fdcId, name: f.description, brand: f.brandOwner || "",
      nutrients: (f.foodNutrients || []).map(n => ({ name:n.nutrientName, value:n.value, unit:n.unitName }))
    })));
  } catch {
    res.status(500).json({ error: "Food database search failed." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Nourish AI running on http://localhost:${port}`));
