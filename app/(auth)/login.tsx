import React, { useState } from 'react';
import { View, StyleSheet, TextInput, Alert, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Stack, router } from 'expo-router';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [twoFactorCode, setTwoFactorCode] = useState('');
    const [loading, setLoading] = useState(false);
    const {
        signInAsGuest,
        signInWithEmail: signInWithEmailAction,
        pendingTwoFactorChallenge,
        verifyTwoFactorCode: verifyTwoFactorCodeAction,
        cancelTwoFactorChallenge,
    } = useAuth();

    async function handleSignIn() {
        if (!email.trim() || !password) {
            Alert.alert('Champs requis', 'Saisissez votre email et votre mot de passe.');
            return;
        }

        try {
            setLoading(true);
            await signInWithEmailAction(email.trim().toLowerCase(), password);
            if (!pendingTwoFactorChallenge) {
                setPassword('');
            }
        } catch (error: any) {
            Alert.alert('Connexion impossible', error?.message || 'Impossible de se connecter');
        } finally {
            setLoading(false);
        }
    }

    async function handleVerifyTwoFactor() {
        if (twoFactorCode.length !== 6) {
            Alert.alert('Code invalide', 'Entrez le code a 6 chiffres de votre application d authentification.');
            return;
        }

        try {
            setLoading(true);
            await verifyTwoFactorCodeAction(twoFactorCode);
            setTwoFactorCode('');
            setPassword('');
        } catch (error: any) {
            Alert.alert('Verification impossible', error?.message || 'Impossible de verifier le code 2FA');
        } finally {
            setLoading(false);
        }
    }

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: 'Connexion' }} />
            <Text style={styles.header}>Seedup</Text>

            {!pendingTwoFactorChallenge ? (
                <>
                    <View style={styles.verticallySpaced}>
                        <TextInput
                            onChangeText={(text) => setEmail(text)}
                            value={email}
                            placeholder="email@address.com"
                            autoCapitalize="none"
                            keyboardType="email-address"
                            style={styles.input}
                        />
                    </View>
                    <View style={styles.verticallySpaced}>
                        <TextInput
                            onChangeText={(text) => setPassword(text)}
                            value={password}
                            secureTextEntry={true}
                            placeholder="Mot de passe"
                            autoCapitalize="none"
                            style={styles.input}
                        />
                    </View>
                    <View style={[styles.verticallySpaced, styles.mt20]}>
                        <TouchableOpacity
                            style={[styles.button, loading && styles.disabled]}
                            onPress={handleSignIn}
                            disabled={loading}
                        >
                            <Text style={styles.buttonText}>
                                {loading ? 'Connexion...' : 'Se connecter'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    <View style={styles.verticallySpaced}>
                        <TouchableOpacity
                            style={[styles.button, { backgroundColor: '#34C759' }]}
                            onPress={signInAsGuest}
                        >
                            <Text style={styles.buttonText}>Continuer en invite</Text>
                        </TouchableOpacity>
                    </View>
                    <View style={styles.verticallySpaced}>
                        <TouchableOpacity onPress={() => router.push('/signup')}>
                            <Text style={styles.linkText}>Vous n avez pas de compte ? Inscrivez-vous</Text>
                        </TouchableOpacity>
                    </View>
                </>
            ) : (
                <>
                    <Text style={styles.twoFactorTitle}>Verification 2FA</Text>
                    <Text style={styles.twoFactorText}>
                        Entrez le code a 6 chiffres genere par votre application d authentification pour {pendingTwoFactorChallenge.email}.
                    </Text>
                    <View style={styles.verticallySpaced}>
                        <TextInput
                            onChangeText={(text) => setTwoFactorCode(text.replace(/\D/g, '').slice(0, 6))}
                            value={twoFactorCode}
                            placeholder="123456"
                            keyboardType="number-pad"
                            maxLength={6}
                            style={styles.input}
                        />
                    </View>
                    <View style={[styles.verticallySpaced, styles.mt20]}>
                        <TouchableOpacity
                            style={[styles.button, loading && styles.disabled]}
                            onPress={handleVerifyTwoFactor}
                            disabled={loading || twoFactorCode.length !== 6}
                        >
                            <Text style={styles.buttonText}>
                                {loading ? 'Verification...' : 'Valider le code'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    <View style={styles.verticallySpaced}>
                        <TouchableOpacity
                            style={[styles.secondaryButton, loading && styles.disabled]}
                            onPress={() => {
                                cancelTwoFactorChallenge();
                                setTwoFactorCode('');
                            }}
                            disabled={loading}
                        >
                            <Text style={styles.secondaryButtonText}>Retour</Text>
                        </TouchableOpacity>
                    </View>
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 40,
        padding: 12,
        flex: 1,
        backgroundColor: '#fff',
        justifyContent: 'center'
    },
    header: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 40,
        textAlign: 'center',
        color: '#333'
    },
    verticallySpaced: {
        paddingTop: 4,
        paddingBottom: 4,
        alignSelf: 'stretch',
    },
    mt20: {
        marginTop: 20,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 15,
        borderRadius: 8,
        backgroundColor: '#f9f9f9',
        fontSize: 16
    },
    button: {
        backgroundColor: '#007AFF',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center'
    },
    disabled: {
        opacity: 0.6
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    },
    linkText: {
        color: '#007AFF',
        textAlign: 'center',
        marginTop: 10
    },
    secondaryButton: {
        backgroundColor: '#F3F4F6',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center'
    },
    secondaryButtonText: {
        color: '#111827',
        fontWeight: '600',
        fontSize: 16
    },
    twoFactorTitle: {
        fontSize: 22,
        fontWeight: '700',
        textAlign: 'center',
        color: '#333',
        marginBottom: 12,
    },
    twoFactorText: {
        fontSize: 15,
        lineHeight: 22,
        color: '#666',
        textAlign: 'center',
        marginBottom: 12,
    }
});
