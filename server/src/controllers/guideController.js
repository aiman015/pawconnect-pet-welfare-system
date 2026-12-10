import CareGuide from '../models/CareGuide.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';

export const getGuides = asyncHandler(async (req, res) => {
  const { species, topic, search } = req.query;
  const filter = {};

  if (species && species !== 'all') {
    filter.species = String(species).toLowerCase().trim();
  }

  let guides = await CareGuide.find(filter).sort({ species: 1 });

  if (topic && topic !== 'all') {
    guides = guides.map((g) => {
      const obj = g.toObject();
      return {
        ...obj,
        topics: obj.topics.filter((t) => t.key === topic),
      };
    });
  }

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    guides = guides
      .map((g) => {
        const obj = typeof g.toObject === 'function' ? g.toObject() : g;
        const matchingTopics = obj.topics.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q) ||
            t.tips.some((tip) => tip.toLowerCase().includes(q))
        );
        const matchesHeader =
          obj.title.toLowerCase().includes(q) ||
          obj.overview.toLowerCase().includes(q);
        return {
          ...obj,
          topics: matchingTopics.length > 0 ? matchingTopics : matchesHeader ? obj.topics : [],
          _matched: matchesHeader || matchingTopics.length > 0,
        };
      })
      .filter((g) => g._matched);
  }

  return apiSuccess(
    res,
    { guides, total: guides.length },
    'Care guides fetched successfully.'
  );
});

export const getGuideBySpecies = asyncHandler(async (req, res) => {
  const species = String(req.params.species).toLowerCase().trim();
  const guide = await CareGuide.findOne({ species });

  if (!guide) {
    throw new ApiError(404, `Care guide not found for species: ${species}`);
  }

  return apiSuccess(res, { guide }, 'Species care guide fetched successfully.');
});

