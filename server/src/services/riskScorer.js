const config = require('../config');
const { v4: uuidv4 } = require('uuid');

/**
 * Calculate risk score and tier for a single exception
 */
function scoreException(exception) {
  const rawScore = exception.base_score * exception.confidence_factor;
  const risk_score = Math.round(Math.min(100, Math.max(0, rawScore)));

  let risk_tier;
  if (risk_score >= config.RISK_TIERS.HIGH) risk_tier = 'HIGH';
  else if (risk_score >= config.RISK_TIERS.MEDIUM) risk_tier = 'MEDIUM';
  else risk_tier = 'LOW';

  return {
    id: uuidv4(),
    risk_score,
    risk_tier,
    created_at: new Date().toISOString(),
    ...exception,
  };
}

/**
 * Score all exceptions
 */
function scoreAll(rawExceptions) {
  return rawExceptions.map(scoreException).sort((a, b) => b.risk_score - a.risk_score);
}

module.exports = { scoreException, scoreAll };
