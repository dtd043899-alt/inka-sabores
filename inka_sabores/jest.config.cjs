// Configuración de Jest (pruebas unitarias y de componentes)
module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/src/setupTests.js"],
  moduleNameMapper: {
    "\.(css)$": "identity-obj-proxy",
    "\.(png|jpg|svg)$": "identity-obj-proxy"
  }
};
