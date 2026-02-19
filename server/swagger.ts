import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Loan Lifecycle API",
      version: "1.0.0",
      description: "API documentation for Loan Application Lifecycle",
    },
    servers: [
      {
        url: "http://localhost:3000",
      },
    ],
  },

  // 🔥 VERY IMPORTANT LINE FOR YOUR STRUCTURE
  apis: ["./server/routes/*.ts"],

};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
