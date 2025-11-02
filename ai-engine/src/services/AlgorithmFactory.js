// ai-engine/src/services/AlgorithmFactory.js
const AI_AlphaBeta = require('../ai/AI.js');
const AI_MCTS = require('../ai/AI_mcts.js');
const AI_GA = require('../ai/AI_GeneticAlgorithm.js');

class AlgorithmFactory {
  static create(algo, params = {}) {
    switch (algo) {
      case 'ALPHABETA': {
        const ai = new AI_AlphaBeta();
        if (params.calculate_time_ms) ai.calculateTime = params.calculate_time_ms;
        if (params.outcome_depth) ai.outcomeDepth = params.outcome_depth;
        return ai;
      }
      case 'MCTS': {
        const ai = new AI_MCTS();
        if (params.time_ms) ai.timeMs = params.time_ms;
        if (params.max_rollout) ai.maxRollout = params.max_rollout;
        if (params.explore_c) ai.exploreC = params.explore_c;
        ai.calculateTime = ai.timeMs;
        return ai;
      }
      case 'GA': {
        const ai = new AI_GA();
        if (params.calculate_time_ms) ai.calculateTime = params.calculate_time_ms;
        if (params.outcome_depth) ai.outcomeDepth = params.outcome_depth;
        return ai;
      }
      default:
        throw new Error('Unknown algorithm');
    }
  }
}

module.exports = AlgorithmFactory;
