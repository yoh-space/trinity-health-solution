import { useSSO, useAuth } from "@clerk/expo";
import { useState, useEffect, useRef } from "react";
import { useSignIn, useSignUp } from "@clerk/expo/legacy";
import { isClerkAPIResponseError, useClerk } from "@clerk/expo";
import { TextInput, Button, ScrollView } from "react-native";
import * as AuthSession from "expo-auth-session";
import { useRouter, useNavigation, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { RFValue } from "react-native-responsive-fontsize";
import GoogleIcon from "../components/icons/GoogleIcon";
import { AUTHENTICATED_HOME_TABS } from "../constants/authRoutes";
import { useTrinityStore } from "../store/useTrinityStore";

WebBrowser.maybeCompleteAuthSession();

type OAuthStrategy = "oauth_google";

const LoginScreen = () => {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const activated = useRef(false);
  const navigation = useNavigation();
  useEffect(
    () =>
      navigation.addListener("beforeRemove", () => {
        if (!activated.current && !isSignedIn)
          useTrinityStore.getState().queueLesson(null);
      }),
    [navigation, isSignedIn],
  );
  const { startSSOFlow } = useSSO();
  const authReturnTo = useTrinityStore((state) => state.authReturnTo);
  const am = useTrinityStore((state) => state.language) === "am";

  const { setActive: activate } = useClerk();
  const { signIn, isLoaded: canSignIn } = useSignIn();
  const { signUp, isLoaded: canSignUp } = useSignUp();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<"login" | "register" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function emailLogin() {
    if (!canSignIn || !canSignUp || busy) return;
    setBusy(true);
    setError("");
    try {
      if (mode) {
        const result =
          mode === "login"
            ? await signIn.attemptFirstFactor({
                strategy: "email_code",
                code: code.trim(),
              })
            : await signUp.attemptEmailAddressVerification({
                code: code.trim(),
              });
        if (result.status !== "complete" || !result.createdSessionId) {
          setError(
            am
              ? "ኢንተርኔትዎን ያረጋግጡና እንደገና ይሞክሩ።"
              : "Additional verification required. Please contact Trinity for help.",
          );
          return;
        }
        activated.current = true;
        await activate({ session: result.createdSessionId });
        return;
      }
      try {
        const attempt = await signIn.create({ identifier: email.trim() });
        const factor = attempt.supportedFirstFactors?.find(
          (f) => f.strategy === "email_code",
        );
        if (factor?.strategy !== "email_code")
          throw new Error("Email code unavailable");
        await signIn.prepareFirstFactor({
          strategy: "email_code",
          emailAddressId: factor.emailAddressId,
        });
        setMode("login");
      } catch (e) {
        if (
          !isClerkAPIResponseError(e) ||
          e.errors[0]?.code !== "form_identifier_not_found"
        )
          throw e;
        await signUp.create({ emailAddress: email.trim() });
        await signUp.prepareEmailAddressVerification({
          strategy: "email_code",
        });
        setMode("register");
      }
    } catch {
      setError(
        am
          ? "ትክክለኛ ኢሜይል ወይም ስልክ ቁጥር ያስገቡ።"
          : mode
            ? "Check your code or request a new one."
            : "Unable to send a code. Check your email or use Google.",
      );
    } finally {
      setBusy(false);
    }
  }
  const onPress = async ({ strategy }: { strategy: OAuthStrategy }) => {
    setError("");
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy,
        redirectUrl: AuthSession.makeRedirectUri({
          scheme: "trinityhealth",
          path: "sso-callback",
        }),
      });
      if (!createdSessionId || !setActive) return;

      activated.current = true;
      await setActive({
        session: createdSessionId,
        navigate: async ({ decorateUrl }) => {
          const destination = authReturnTo ?? AUTHENTICATED_HOME_TABS;
          const url = decorateUrl(destination);

          if (url.startsWith("http") && typeof window !== "undefined") {
            window.location.href = url;
          } else {
            router.replace(url as Href);
          }
        },
      });
    } catch (err) {
      const message = String(err);
      if (message.includes("already signed in")) {
        return;
      }

      setError(
        am
          ? "ኢንተርኔትዎን ያረጋግጡና እንደገና ይሞክሩ።"
          : "Google sign-in did not finish. Try again or continue with email.",
      );
    }
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <View style={styles.card}>
        {/* <Image
          source={require("./assets/icon.png")} // Ensure the correct path to your logo image file
          style={styles.logo}
        /> */}
        <Text style={styles.title}>
          {am ? "ይግቡ ወይም መለያ ይፍጠሩ" : "Log in to your account"}
        </Text>
        <Text style={styles.subtitle}>
          {am
            ? "ጥያቄዎን ለመጠበቅና በመለያዎ ለማስቀመጥ መጀመሪያ ይግቡ ወይም መለያ ይፍጠሩ።"
            : "Welcome! Please login below."}
        </Text>
        <TouchableOpacity
          style={styles.buttonGoogle}
          onPress={() => {
            onPress({ strategy: "oauth_google" });
          }}
        >
          <GoogleIcon size={20} />
          <Text style={{ ...styles.buttonText, color: "#344054" }}>
            {am ? "በጉግል ወይም በስልክ ይግቡ" : "Continue with Google"}
          </Text>
        </TouchableOpacity>

        <TextInput
          style={styles.buttonGoogle}
          accessibilityLabel={am ? "የኢሜይል አድራሻ" : "Email address"}
          placeholder={am ? "የኢሜይል አድራሻ" : "Email address"}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          editable={!mode && !busy}
        />
        {mode && (
          <TextInput
            style={styles.buttonGoogle}
            accessibilityLabel="Email verification code"
            placeholder="Code from your email"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            value={code}
            onChangeText={setCode}
          />
        )}
        {error && (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
        )}
        <Button
          disabled={
            busy || !canSignIn || !canSignUp || !(mode ? code : email).trim()
          }
          title={mode ? "Verify email" : "Continue with email"}
          onPress={() => void emailLogin()}
        />
        {mode && (
          <Button
            title="Change email or request another code"
            disabled={busy}
            onPress={() => {
              setMode(null);
              setCode("");
              setError("");
            }}
          />
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#fff",
  },
  card: {
    backgroundColor: "#fff",
    padding: 10,
    alignItems: "center",
    width: "98%",
  },
  logo: {
    width: 74,
    height: 74,
    marginTop: 20,
  },
  title: {
    marginTop: 49,
    fontSize: RFValue(24),
    fontFamily: "Righteous_400Regular",
  },
  subtitle: {
    marginTop: 8,
    fontSize: RFValue(16),
    color: "#000",
    fontFamily: "Righteous_400Regular",
    marginBottom: 32,
    textAlign: "center",
  },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#D0D5DD",
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
    fontFamily: "Righteous_400Regular",
    fontSize: RFValue(16),
  },
  buttonEmail: {
    backgroundColor: "#0D87E1",
    padding: 15,
    borderRadius: 10,
    width: "100%",
    marginBottom: 24,
    minHeight: 44,
  },
  buttonText: {
    textAlign: "center",
    color: "#FFF",
    fontFamily: "Righteous_400Regular",
    fontSize: RFValue(16),
  },
  buttonTextWithIcon: {
    marginLeft: 10,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "#000",
  },
  dividerText: {
    marginHorizontal: 10,
    color: "#000",
    fontFamily: "Righteous_400Regular",
  },
  buttonGoogle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D0D5DD",
    width: "100%",
    marginBottom: 12,
    height: 44,
  },
  errorText: {
    fontSize: RFValue(16),
    color: "tomato",
    fontFamily: "Righteous_400Regular",
    alignSelf: "flex-start",
    marginBottom: 8,
    marginLeft: 4,
  },
});

export default LoginScreen;
