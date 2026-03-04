module.exports = {
  projects: [
    {
      displayName: "js",
      testMatch: ["<rootDir>/tests/**/*.test.js"],
    },
    {
      displayName: "ts",
      testMatch: ["<rootDir>/ts/tests/**/*.test.ts"],
      transform: {
        "^.+\\.ts$": ["ts-jest", { tsconfig: "ts/tsconfig.json" }],
      },
    },
  ],
};
