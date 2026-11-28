// Envía siempre JSON y evita que el navegador guarde respuestas de cuenta.
export function sendJson(response, statusCode, data, headers = {}) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify(data));
}

// Lee el JSON que envía React. El límite protege al servidor de cuerpos enormes.
export async function readJsonBody(request) {
  let rawBody = "";

  for await (const chunk of request) {
    rawBody += chunk;
    if (rawBody.length > 10_000) {
      throw Object.assign(new Error("El formulario es demasiado grande."), { statusCode: 413 });
    }
  }

  try {
    return JSON.parse(rawBody || "{}");
  } catch {
    throw Object.assign(new Error("El formato de la solicitud no es válido."), { statusCode: 400 });
  }
}

export function sendError(response, error) {
  const statusCode = error.statusCode || 500;

  // Los detalles internos quedan en la terminal; al navegador solo llega un mensaje general.
  if (statusCode === 500) console.error(error);
  sendJson(response, statusCode, {
    error: statusCode === 500 ? "Ocurrió un error interno." : error.message,
  });
}
