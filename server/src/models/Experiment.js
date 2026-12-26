import mongoose from 'mongoose';
import { STATUSES } from '../config/constants.js';

const experimentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Experiment title is required'],
    trim: true,
  },
  algorithm: {
    type: String,
    required: [true, 'Algorithm is required'],
    trim: true,
  },
  dataset: {
    type: String,
    required: [true, 'Dataset is required'],
    trim: true,
  },
  accuracy: {
    type: Number,
    min: [0, 'Accuracy must be at least 0'],
    max: [100, 'Accuracy cannot exceed 100'],
    default: null,
  },
  precision: {
    type: Number,
    min: [0, 'Precision must be at least 0'],
    max: [100, 'Precision cannot exceed 100'],
    default: null,
  },
  recall: {
    type: Number,
    min: [0, 'Recall must be at least 0'],
    max: [100, 'Recall cannot exceed 100'],
    default: null,
  },
  f1Score: {
    type: Number,
    min: [0, 'F1 score must be at least 0'],
    max: [100, 'F1 score cannot exceed 100'],
    default: null,
  },
  hyperparameters: {
    type: String,
    trim: true,
    default: '',
  },
  notes: {
    type: String,
    trim: true,
    default: '',
  },
  status: {
    type: String,
    enum: STATUSES,
    default: 'Planned',
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, { timestamps: true });

export default mongoose.model('Experiment', experimentSchema);