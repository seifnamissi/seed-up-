import React, { useState } from 'react';
import { View, StyleSheet, TextInput, Alert, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Stack } from 'expo-router';

export default function Signup() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [role, setRole] = useState('investor'); // default
    const { signUpWithEmail: signUpWithEmailAction } = useAuth();

    async function handleSignUp() {
        if (!email.trim() || !password) {
            Alert.alert('Champs requis', 'Saisissez votre email et votre mot de passe.');
            return;
        }

        try {
            setLoading(true);
            await signUpWithEmailAction({
                email: email.trim(),
                password,
                role: role === 'porteur' ? 'PORTEUR' : 'INVESTOR',
            });
            Alert.alert('Compte cree', 'Votre compte a ete cree et vous etes maintenant connecte.');
        } catch (error: any) {
            Alert.alert('Creation impossible', error?.message || 'Impossible de creer le compte');
        } finally {
            setLoading(false);
        }
    }

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: 'Créer un compte' }} />
            <Text style={styles.header}>Rejoindre Seedup</Text>

            <View style={styles.verticallySpaced}>
                <TextInput
                    onChangeText={(text) => setEmail(text)}
                    value={email}
                    placeholder="email@address.com"
                    autoCapitalize="none"
                    style={styles.input}
                />
            </View>
            <View style={styles.verticallySpaced}>
                <TextInput
                    onChangeText={(text) => setPassword(text)}
                    value={password}
                    secureTextEntry={true}
                    placeholder="Password"
                    autoCapitalize="none"
                    style={styles.input}
                />
            </View>

            <View style={styles.verticallySpaced}>
                <Text style={styles.label}>Je suis :</Text>
                <View style={styles.roleContainer}>
                    <TouchableOpacity
                        style={[styles.roleButton, role === 'investor' && styles.roleActive]}
                        onPress={() => setRole('investor')}
                    >
                        <Text style={[styles.roleText, role === 'investor' && styles.roleTextActive]}>Investisseur</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.roleButton, role === 'porteur' && styles.roleActive]}
                        onPress={() => setRole('porteur')}
                    >
                        <Text style={[styles.roleText, role === 'porteur' && styles.roleTextActive]}>Porteur de projet</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={[styles.verticallySpaced, styles.mt20]}>
                <TouchableOpacity
                    style={[styles.button, loading && styles.disabled]}
                    onPress={handleSignUp}
                    disabled={loading}
                >
                    <Text style={styles.buttonText}>
                        {loading ? 'Loading...' : 'Sign up'}
                    </Text>
                </TouchableOpacity>
            </View>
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
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 30,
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
    label: {
        marginBottom: 10,
        fontSize: 16,
        color: '#666'
    },
    roleContainer: {
        flexDirection: 'row',
        gap: 10
    },
    roleButton: {
        flex: 1,
        padding: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        alignItems: 'center'
    },
    roleActive: {
        backgroundColor: '#007AFF',
        borderColor: '#007AFF'
    },
    roleText: {
        color: '#333'
    },
    roleTextActive: {
        color: '#fff',
        fontWeight: 'bold'
    }
});
