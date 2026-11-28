'use strict';

// Pardon Run - the farmer: the chaser AI.
// Four states:
//   chase  - runs behind the turkey; his speed scales with the stage, and he
//            closes in as the alert meter fills.
//   search - the turkey is hidden in corn: he slows, looks around with a "?"
//            bubble, and the alert meter drains.
//   lunge  - when close and alerted: a "!" telegraph and wind-up, then a dash
//            with his net. A miss leaves him tired.
//   tired  - a brief slow window after a missed lunge: the fair escape.
// The gap is the distance in world pixels between him and the turkey; when it
// closes to grabbing range the turkey is caught.

PR.farmer = {
  gapPx: 430,
  alert: 0, // 0..100, the catch meter shown in the HUD
  state: 'chase',
  stateT: 0,
  lungeCooldownT: 0,
  hiddenT: 0, // how long the turkey has been continuously hidden
  visibleT: 0, // how long it has been continuously visible
  lookPhase: 0, // head-turn animation while searching

  reset() {
    const farmer = PR.farmer;
    farmer.gapPx = 430;
    farmer.alert = 0;
    farmer.state = 'chase';
    farmer.stateT = 0;
    farmer.lungeCooldownT = 0;
    farmer.hiddenT = 0;
    farmer.visibleT = 0;
    farmer.lookPhase = 0;
  },

  worldX(turkeyWorldX) {
    return turkeyWorldX - PR.farmer.gapPx;
  },

  // Advance the AI. situation: {turkeyHidden, stage}. Returns events the main
  // loop reacts to: {type:'spotted'}, {type:'lungeMissed'}, {type:'caught'}.
  update(dt, situation) {
    const farmer = PR.farmer;
    const events = [];
    const scrollSpeed = situation.stage.scrollSpeed;

    if (farmer.lungeCooldownT > 0) farmer.lungeCooldownT -= dt;
    farmer.stateT += dt;

    if (situation.turkeyHidden) {
      farmer.hiddenT += dt;
      farmer.visibleT = 0;
    } else {
      farmer.visibleT += dt;
      farmer.hiddenT = 0;
    }

    // His speed relative to the scrolling world: positive closes the gap.
    let closingSpeed = 0;
    // A ducking turkey covers ground slower, so the farmer gains on it in
    // the open; in corn the search still costs him more than that.
    const duckGain = (1 - (situation.turkeySpeedFactor ?? 1)) * scrollSpeed * 0.7;

    if (farmer.state === 'chase') {
      // Base pace: he nearly keeps up; a full alert meter makes him quicker
      // than the turkey, so standing in the open is never safe for long.
      closingSpeed = -8 + (farmer.alert / 100) * 46 + duckGain;
      if (farmer.hiddenT > 0.35) {
        farmer.enterState('search');
      } else if (farmer.alert >= 100 || (farmer.gapPx < 165 && farmer.alert > 45)) {
        if (farmer.lungeCooldownT <= 0) {
          farmer.enterState('lungeTelegraph');
          events.push({ type: 'spotted' });
        }
      }
    } else if (farmer.state === 'search') {
      closingSpeed = -165 + duckGain; // he falls behind while he looks around
      farmer.lookPhase += dt * 3.2;
      if (farmer.visibleT > 0.5) farmer.enterState('chase');
    } else if (farmer.state === 'lungeTelegraph') {
      closingSpeed = -30; // he crouches and winds up
      if (farmer.stateT >= 0.45) farmer.enterState('lungeDash');
    } else if (farmer.state === 'lungeDash') {
      closingSpeed = 545; // the dash
      if (farmer.stateT >= 0.38) {
        farmer.enterState('tired');
        farmer.alert = 38;
        farmer.lungeCooldownT = 1.7;
        events.push({ type: 'lungeMissed' });
      }
    } else if (farmer.state === 'tired') {
      closingSpeed = -215; // bent over, catching his breath
      if (farmer.stateT >= 1.15) farmer.enterState('chase');
    }

    farmer.gapPx -= closingSpeed * dt;
    // The gap may go negative: a dash that misses slides him past the
    // turkey, and he has to fall back behind it again while he recovers.
    farmer.gapPx = PR.clamp(farmer.gapPx, -80, 560);

    // The alert meter: fills only while he is genuinely close behind a
    // visible turkey, drains while it hides or while he trails far back.
    if (farmer.state === 'search') {
      farmer.alert = Math.max(0, farmer.alert - 58 * dt);
    } else if (farmer.state === 'chase') {
      if (!situation.turkeyHidden && farmer.gapPx < 430) {
        farmer.alert += ((430 - farmer.gapPx) / 430) * 58 * dt;
      } else {
        farmer.alert -= 11 * dt;
      }
      farmer.alert = PR.clamp(farmer.alert, 0, 100);
    }

    // The grab itself: he must be at the turkey (not past it) with his net
    // ready - not while searching or bent over tired, which is the fair
    // escape window - and he can only net a turkey whose feet are within
    // reach, so a jump timed over the dash makes the lunge miss.
    const canGrab = farmer.state === 'chase' || farmer.state === 'lungeTelegraph' || farmer.state === 'lungeDash';
    if (canGrab && farmer.gapPx >= 0 && farmer.gapPx <= 30 && (situation.turkeyLiftPx ?? 0) <= 90) {
      events.push({ type: 'caught' });
    }
    return events;
  },

  enterState(state) {
    PR.farmer.state = state;
    PR.farmer.stateT = 0;
  },

  // The turkey stumbled on an obstacle: the farmer gains ground and certainty.
  onTurkeyStumble() {
    const farmer = PR.farmer;
    farmer.gapPx = Math.max(46, farmer.gapPx - 150);
    farmer.alert = PR.clamp(farmer.alert + 24, 0, 100);
    if (farmer.state === 'search' || farmer.state === 'tired') farmer.enterState('chase');
  },
};
