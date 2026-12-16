import { Router } from "express";

const router = Router();

router.post("/", (req, res) => {
  console.log("\n========== CALLBACK RECEIVED ==========");
  console.log(JSON.stringify(req.body, null, 2));
  console.log("=======================================\n");

  return res.status(200).json({
    success: true,
    message: "Callback received successfully",
  });
});

export default router;