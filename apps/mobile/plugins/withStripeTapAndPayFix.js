const { withProjectBuildGradle } = require("@expo/config-plugins");

const MARKER = "// RYVO_STRIPE_TAPANDPAY_GRADLE_FIX";

module.exports = function withStripeTapAndPayFix(config) {
  return withProjectBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") {
      throw new Error("Ryvo Stripe fix expects Groovy build.gradle");
    }

    let contents = config.modResults.contents;

    if (!contents.includes(MARKER)) {
      contents += `

${MARKER}
subprojects { p ->
    if (p.name == "stripe_stripe-react-native") {
        p.dependencies.components.withModule(
            "com.stripe:stripe-android-issuing-push-provisioning"
        ) { details ->
            details.allVariants {
                withDependencies { deps ->
                    deps.removeAll { dep ->
                        dep.group == "com.google.android.gms" &&
                        dep.name == "play-services-tapandpay"
                    }
                }
            }
        }
    }
}
`;
    }

    config.modResults.contents = contents;
    return config;
  });
};
