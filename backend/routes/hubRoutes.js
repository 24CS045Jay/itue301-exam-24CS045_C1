const express = require('express');
const Hub = require('../models/Hub');
const cache = require('../config/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const HUBS_CACHE_KEY = 'hubs:all';

// GET /api/v1/hubs (Public, cached for 60 seconds)
router.get('/', async function (req, res, next) {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);

    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        hubs: cachedHubs
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      hubs: hubs
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/hubs/:id (Agent only, toggles isOperational and clears cache)
router.patch('/:id', authGuard, authorize('agent'), async function (req, res, next) {
  try {
    const hub = await Hub.findById(req.params.id);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.'
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    // Invalidate cache so next GET fetches updated hub data
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      hub: hub
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
