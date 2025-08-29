/* Picking provided fields from the request */
function pickProvided(parsed, rawBody) {
  return Object.fromEntries(
    Object.entries(parsed).filter(([k, v]) =>
      Object.prototype.hasOwnProperty.call(rawBody, k)
    )
  );
}

module.exports = { pickProvided };
