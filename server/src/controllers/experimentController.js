import Experiment from '../models/Experiment.js';
import { AppError } from '../config/error.js';
import { METRIC_MAX, METRIC_MIN, ROLES, STATUSES } from '../config/constants.js';

const textLimits = { title: 160, algorithm: 100, dataset: 160, hyperparameters: 5000, notes: 10000 };
const metricFields = ['accuracy', 'precision', 'recall', 'f1Score'];
const editableFields = [...Object.keys(textLimits), ...metricFields, 'status'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function validateAndPick(body, { creating = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object.', 400);
  }
  const values = {};
  for (const field of editableFields) {
    if (!Object.hasOwn(body, field)) continue;
    const value = body[field];
    if (Object.hasOwn(textLimits, field)) {
      if (typeof value !== 'string') throw new AppError(`${field} must be text.`, 400);
      const trimmed = value.trim();
      if (trimmed.length > textLimits[field]) {
        throw new AppError(`${field} must be ${textLimits[field]} characters or fewer.`, 400);
      }
      values[field] = trimmed;
    } else if (metricFields.includes(field)) {
      if (value === null || value === '') {
        values[field] = null;
      } else {
        const number = typeof value === 'number' ? value : Number(value);
        if (!Number.isFinite(number) || number < METRIC_MIN || number > METRIC_MAX) {
          throw new AppError(`${field} must be a number between ${METRIC_MIN} and ${METRIC_MAX}.`, 400);
        }
        values[field] = number;
      }
    } else if (field === 'status') {
      if (typeof value !== 'string' || !STATUSES.includes(value)) {
        throw new AppError(`status must be one of: ${STATUSES.join(', ')}.`, 400);
      }
      values.status = value;
    }
  }
  if (creating) {
    for (const field of ['title', 'algorithm', 'dataset']) {
      if (!values[field]) throw new AppError(`${field} is required.`, 400);
    }
  } else if (Object.keys(values).length === 0) {
    throw new AppError('Provide at least one supported experiment field to update.', 400);
  }
  return values;
}

function canEdit(experiment, user) {
  return experiment.userId.toString() === user.id;
}

export async function createExperiment(req, res) {
  const values = validateAndPick(req.body, { creating: true });
  const experiment = await Experiment.create({ ...values, userId: req.user.id });
  return res.status(201).json({ success: true, data: { experiment } });
}

export async function listExperiments(req, res) {
  const filter = req.user.role === ROLES.ADMIN ? {} : { userId: req.user.id };
  if (req.query.algorithm) filter.algorithm = req.query.algorithm.trim();
  if (req.query.status) {
    if (!STATUSES.includes(req.query.status)) throw new AppError('Invalid status filter.', 400);
    filter.status = req.query.status;
  }
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const sortOrder = req.query.sort === 'asc' ? 1 : -1;
  if (req.query.sort && !['asc', 'desc'].includes(req.query.sort)) {
    throw new AppError('sort must be asc or desc.', 400);
  }
  const experiments = await Experiment.find(filter)
    .populate('userId', 'name email')
    .sort({ createdAt: sortOrder });
  return res.status(200).json({
    success: true,
    data: { experiments, count: experiments.length },
  });
}

export async function getExperiment(req, res) {
  const experiment = await Experiment.findById(req.params.id).populate('userId', 'name email');
  if (!experiment) throw new AppError('Experiment not found.', 404);
  if (req.user.role !== ROLES.ADMIN && !canEdit(experiment, req.user)) {
    throw new AppError('You do not have access to this experiment.', 403);
  }
  return res.status(200).json({ success: true, data: { experiment } });
}

export async function updateExperiment(req, res) {
  const experiment = await Experiment.findById(req.params.id);
  if (!experiment) throw new AppError('Experiment not found.', 404);
  if (!canEdit(experiment, req.user)) {
    throw new AppError('You can only update your own experiments.', 403);
  }
  const values = validateAndPick(req.body);
  Object.assign(experiment, values);
  await experiment.save();
  return res.status(200).json({ success: true, data: { experiment } });
}

export async function deleteExperiment(req, res) {
  const experiment = await Experiment.findById(req.params.id);
  if (!experiment) throw new AppError('Experiment not found.', 404);
  if (req.user.role !== ROLES.ADMIN && !canEdit(experiment, req.user)) {
    throw new AppError('You can only delete your own experiments.', 403);
  }
  await experiment.deleteOne();
  return res.status(200).json({ success: true, message: 'Experiment deleted.' });
}
