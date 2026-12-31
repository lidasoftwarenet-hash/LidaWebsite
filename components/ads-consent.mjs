// Google Advertising Products in the IAB Global Vendor List.
const GOOGLE_VENDOR = 755;
const COMPLETE_TCF_EVENTS = ['tcloaded', 'useractioncomplete'];

export function hasGoogleTcfPermission(data, success) {
  if (!success || data?.cmpStatus !== 'loaded' || !COMPLETE_TCF_EVENTS.includes(data.eventStatus)) return false;
  if (data.gdprApplies === false) return true;
  if (data.gdprApplies !== true || !data.tcString) return false;

  const purposeAllowed = (id, allowLegitimateInterest = false) => {
    const restriction = data.publisher?.restrictions?.[id]?.[GOOGLE_VENDOR];
    const consent = data.vendor?.consents?.[GOOGLE_VENDOR] === true && data.purpose?.consents?.[id] === true;
    const legitimateInterest = data.vendor?.legitimateInterests?.[GOOGLE_VENDOR] === true &&
      data.purpose?.legitimateInterests?.[id] === true;
    return (consent && (restriction === undefined || restriction === 1)) ||
      (allowLegitimateInterest && legitimateInterest && (restriction === undefined || restriction === 2));
  };

  // This rollout serves no limited or non-personalized fallback on declined EU consent.
  return [1, 3, 4].every(id => purposeAllowed(id)) &&
    [2, 7, 9, 10].every(id => purposeAllowed(id, true));
}

export function connectGoogleCmp(onPermissionChange) {
  const controls = document.querySelector('[data-ad-privacy-choices]');
  const euButton = controls.querySelector('[data-ad-eu-choice]');
  const usButton = controls.querySelector('[data-ad-us-choice]');
  const googlefc = window.googlefc ??= {};
  googlefc.callbackQueue ??= [];
  const us = googlefc.usstatesoptout ??= {};
  us.overrideDnsLink = true;

  let euAllowed = false;
  let usAllowed = false;
  let paused = false;
  let disconnected = false;

  function notify() {
    onPermissionChange(!paused && euAllowed && usAllowed && navigator.globalPrivacyControl !== true);
  }

  function pause() {
    paused = true;
    notify();
  }

  function setChoiceVisibility(button, visible) {
    if (disconnected) return;
    button.hidden = !visible;
    controls.hidden = euButton.hidden && usButton.hidden;
  }

  euButton.addEventListener('click', () => {
    pause();
    googlefc.callbackQueue.push({ CONSENT_API_READY: () => googlefc.showRevocationMessage() });
  });
  usButton.addEventListener('click', () => {
    pause();
    googlefc.callbackQueue.push({
      INITIAL_US_STATES_OPT_OUT_DATA_READY: () => us.openConfirmationDialog(() => {}),
    });
  });

  googlefc.callbackQueue.push({
    CONSENT_DATA_READY: () => {
      if (typeof window.__tcfapi !== 'function') return;
      window.__tcfapi('addEventListener', 0, (data, success) => {
        setChoiceVisibility(euButton, success && data?.gdprApplies === true &&
          typeof googlefc.showRevocationMessage === 'function');
        euAllowed = hasGoogleTcfPermission(data, success);
        notify();
      });
    },
  });

  googlefc.callbackQueue.push({
    INITIAL_US_STATES_OPT_OUT_DATA_READY: () => {
      const statuses = us.InitialUsStatesOptOutStatusEnum;
      if (!statuses || typeof us.getInitialUsStatesOptOutStatus !== 'function') return;
      const status = us.getInitialUsStatesOptOutStatus();
      const choiceAvailable = typeof us.openConfirmationDialog === 'function';
      setChoiceVisibility(usButton, choiceAvailable &&
        (status === statuses.NOT_OPTED_OUT || status === statuses.OPTED_OUT));
      usAllowed = status === statuses.DOES_NOT_APPLY ||
        (status === statuses.NOT_OPTED_OUT && choiceAvailable);
      notify();
    },
  });

  return () => {
    disconnected = true;
    pause();
    controls.hidden = true;
  };
}
