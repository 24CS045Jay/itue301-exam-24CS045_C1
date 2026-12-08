const express = require('express');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function calculateCharge(weightKg, serviceType) {
  let amount = 50 + 20 * weightKg;
  if (serviceType === 'express') {
    amount = amount * 1.5;
  }
  return Math.round(amount);
}

function generateTrackingId() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return 'SP' + Date.now() + randomDigits;
}

// POST /api/v1/parcels (Customer)
router.post('/', authGuard, authorize('customer'), validateParcel, async function (req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required.'
      });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist or is not operational.'
      });
    }

    const chosenService = serviceType || 'standard';
    const serverCharge = calculateCharge(weightKg, chosenService);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId: trackingId,
      customerId: req.user.id,
      originHubId: originHubId,
      destinationCity: destinationCity,
      weightKg: weightKg,
      serviceType: chosenService,
      charge: serverCharge,
      status: 'booked'
    });

    const customer = await Customer.findById(req.user.id);

    // Emit event asynchronously so API responds 201 immediately
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : ''
    });

    return res.status(201).json({
      success: true,
      parcel: parcel
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/parcels/my (Customer)
router.get('/my', authGuard, authorize('customer'), async function (req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels: parcels
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/parcels/:id/cancel (Owner only)
router.patch('/:id/cancel', authGuard, async function (req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.'
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only cancel your own parcels.'
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only parcels with status "booked" can be cancelled.'
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel: parcel
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/parcels/:id/status (Agent only)
router.patch('/:id/status', authGuard, authorize('agent'), async function (req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.'
      });
    }

    const nextStatus = req.body.status;
    const currentIndex = FLOW.indexOf(parcel.status);
    const nextIndex = FLOW.indexOf(nextStatus);

    if (currentIndex === -1 || nextIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}" to "${nextStatus}".`
      });
    }

    parcel.status = nextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel: parcel
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
