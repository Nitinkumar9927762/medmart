// ─── routes/adminRoutes.js ────────────────────────────────────────────────────
const adminExpress = require('express');
const adminRouter = adminExpress.Router();
const {
  getDashboardAnalytics, getAllUsers, toggleUserBlock, toggleB2BApproval, getInventory,
} = require('../controllers/adminController');
const adminAuth = require('../middleware/auth');

adminRouter.use(adminAuth.protect, adminAuth.authorize('admin', 'super_admin'));
adminRouter.get('/analytics', getDashboardAnalytics);
adminRouter.get('/users', getAllUsers);
adminRouter.put('/users/:id/block', toggleUserBlock);
adminRouter.put('/users/:id/b2b-approval', toggleB2BApproval);
adminRouter.get('/inventory', getInventory);

module.exports = adminRouter;
