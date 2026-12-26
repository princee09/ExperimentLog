import Experiment from '../models/Experiment.js';
import User from '../models/User.js';
import { AppError } from '../config/error.js';

export async function listUsers(req, res) {
  const page = Number.parseInt(req.query.page || '1', 10);
  const limit = Number.parseInt(req.query.limit || '50', 10);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError('page must be positive and limit must be between 1 and 100.', 400);
  }

  const [users, total] = await Promise.all([
    User.find().select('name email role createdAt').sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(),
  ]);
  const counts = await Experiment.aggregate([
    { $group: { _id: '$userId', count: { $sum: 1 } } },
  ]);
  const countByUserId = new Map(counts.map((item) => [item._id.toString(), item.count]));
  const results = users.map((user) => ({
    ...user,
    id: user._id.toString(),
    experimentCount: countByUserId.get(user._id.toString()) ?? 0,
  }));

  return res.status(200).json({
    success: true,
    data: { users: results, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  });
}

export async function getStats(_req, res) {
  const [totalUsers, totalExperiments, completed, running, failed, planned, bestAccuracy] = await Promise.all([
    User.countDocuments(),
    Experiment.countDocuments(),
    Experiment.countDocuments({ status: 'Completed' }),
    Experiment.countDocuments({ status: 'Running' }),
    Experiment.countDocuments({ status: 'Failed' }),
    Experiment.countDocuments({ status: 'Planned' }),
    Experiment.findOne({ accuracy: { $ne: null } })
      .sort({ accuracy: -1, createdAt: -1 })
      .select('title algorithm dataset accuracy userId')
      .populate('userId', 'name email')
      .lean(),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      stats: { totalUsers, totalExperiments, completed, running, failed, planned, bestAccuracy },
    },
  });
}
