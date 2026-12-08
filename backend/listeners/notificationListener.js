const parcelEvents = require('../events/parcelEvents');

function waitTwoSeconds() {
  return new Promise(function (resolve) {
    setTimeout(resolve, 2000);
  });
}

// Listen for 'parcel-booked' and simulate async SMS notification (2 seconds)
parcelEvents.on('parcel-booked', async function (data) {
  try {
    console.log(`[NOTIFY] start | ${new Date().toISOString()} | Tracking: ${data.trackingId} | City: ${data.destinationCity} | Email: ${data.email}`);
    await waitTwoSeconds();
    console.log(`[NOTIFY] done  | ${new Date().toISOString()} | SMS sent for ${data.trackingId}`);
  } catch (error) {
    console.error('[NOTIFY] error:', error.message);
  }
});
