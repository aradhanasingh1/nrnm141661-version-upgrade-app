import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Credit Application API",
      version: "1.0.0",
      description: "Workflow-based Credit Application System",
    },
    servers: [
      {
        url: "http://localhost:8089",
      },
    ],
  },
  apis: ["./server/routes/*.ts"], // adjust path if needed
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
