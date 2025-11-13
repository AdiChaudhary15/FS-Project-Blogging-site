const axios = require('axios');
const CircuitBreaker = require('opossum');
const logger = require('./logger');

// Circuit breaker options
const circuitBreakerOptions = {
  timeout: 5000, // 5 seconds
  errorThresholdPercentage: 50,
  resetTimeout: 30000, // 30 seconds
  rollingCountTimeout: 10000,
  rollingCountBuckets: 10
};

// Create HTTP client with circuit breaker
const createHttpClient = (baseURL, serviceName) => {
  const client = axios.create({
    baseURL,
    timeout: 5000,
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // Request interceptor for correlation ID
  client.interceptors.request.use((config) => {
    if (config.headers['x-request-id']) {
      config.headers['X-Request-ID'] = config.headers['x-request-id'];
    }
    return config;
  });

  // Response interceptor for logging
  client.interceptors.response.use(
    (response) => {
      logger.debug(`HTTP request to ${serviceName} succeeded`, {
        url: response.config.url,
        status: response.status
      });
      return response;
    },
    (error) => {
      logger.error(`HTTP request to ${serviceName} failed`, {
        url: error.config?.url,
        status: error.response?.status,
        message: error.message
      });
      return Promise.reject(error);
    }
  );

  // Create circuit breaker for GET requests
  const breaker = new CircuitBreaker(async (url, config) => {
    return client.get(url, config);
  }, circuitBreakerOptions);

  breaker.on('open', () => {
    logger.warn(`Circuit breaker opened for ${serviceName}`);
  });

  breaker.on('halfOpen', () => {
    logger.info(`Circuit breaker half-open for ${serviceName}`);
  });

  breaker.on('close', () => {
    logger.info(`Circuit breaker closed for ${serviceName}`);
  });

  return {
    get: async (url, config = {}) => {
      try {
        return await breaker.fire(url, config);
      } catch (error) {
        if (error.name === 'CircuitBreakerOpenError') {
          throw new Error(`Service ${serviceName} is temporarily unavailable`);
        }
        throw error;
      }
    },
    post: async (url, data, config = {}) => {
      return client.post(url, data, config);
    },
    put: async (url, data, config = {}) => {
      return client.put(url, data, config);
    },
    delete: async (url, config = {}) => {
      return client.delete(url, config);
    }
  };
};

// Exponential backoff retry
const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      const delay = baseDelay * Math.pow(2, i);
      logger.warn(`Retrying after ${delay}ms (attempt ${i + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

module.exports = {
  createHttpClient,
  retryWithBackoff
};

