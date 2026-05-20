import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import transactionsRouter from "./transactions";
import categoriesRouter from "./categories";
import walletRouter from "./wallet";
import reportsRouter from "./reports";
import notificationsRouter from "./notifications";
import paymentsRouter from "./payments";
import dashboardRouter from "./dashboard";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(transactionsRouter);
router.use(categoriesRouter);
router.use(walletRouter);
router.use(reportsRouter);
router.use(notificationsRouter);
router.use(paymentsRouter);
router.use(dashboardRouter);
router.use(adminRouter);

export default router;
