'use strict';

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function badRequest(message) {
  return new ApiError(400, message);
}

function unauthorized(message = 'Debes iniciar sesión') {
  return new ApiError(401, message);
}

function forbidden(message = 'No tienes permisos para realizar esta acción') {
  return new ApiError(403, message);
}

function notFound(message = 'Recurso no encontrado') {
  return new ApiError(404, message);
}

function conflict(message) {
  return new ApiError(409, message);
}

module.exports = {
  ApiError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict
};
