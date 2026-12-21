import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    TextInput,
    Alert,
    Text,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Stack, router } from 'expo-router';

export default function Signup() {
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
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
                email: email.trim().toLowerCase(),
                password,
                firstName: firstName.trim(),
                lastName: lastName.trim(),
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
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <Stack.Screen options={{ title: 'Créer un compte' }} />
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <Text style={styles.header}>Creer un compte</Text>
                <Text style={styles.subheader}>Renseignez vos informations pour commencer</Text>

                <View style={styles.verticallySpaced}>
                    <Text style={styles.label}>Prenom</Text>
                    <TextInput
                        onChangeText={setFirstName}
                        value={firstName}
                        placeholder="Ex: Ali"
                        placeholderTextColor="#9CA3AF"
                        autoCapitalize="words"
                        style={styles.input}
                    />
                </View>

                <View style={styles.verticallySpaced}>
                    <Text style={styles.label}>Nom</Text>
                    <TextInput
                        onChangeText={setLastName}
                        value={lastName}
                        placeholder="Ex: Ben Salem"
                        placeholderTextColor="#9CA3AF"
                        autoCapitalize="words"
                        style={styles.input}
                    />
                </View>

                <View style={styles.verticallySpaced}>
                    <Text style={styles.label}>Email</Text>
                    <TextInput
                        onChangeText={(text) => setEmail(text)}
                        value={email}
                        placeholder="email@address.com"
                        placeholderTextColor="#9CA3AF"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        style={styles.input}
                    />
                </View>
                <View style={styles.verticallySpaced}>
                    <Text style={styles.label}>Mot de passe</Text>
                    <TextInput
                        onChangeText={(text) => setPassword(text)}
                        value={password}
                        secureTextEntry={true}
                        placeholder="Au moins 6 caracteres"
                        placeholderTextColor="#9CA3AF"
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
                            {loading ? 'Creation...' : 'Creer mon compte'}
                        </Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => router.push('/login')}>
                    <Text style={styles.linkText}>Vous avez deja un compte ? Connectez-vous</Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    content: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 24,
    },
    header: {
        fontSize: 30,
        fontWeight: '800',
        marginBottom: 8,
        textAlign: 'center',
        color: '#111827',
    },
    subheader: {
        fontSize: 14,
        textAlign: 'center',
        color: '#6B7280',
        marginBottom: 20,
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
        borderColor: '#D1D5DB',
        padding: 15,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
        fontSize: 16,
        color: '#111827',
    },
    button: {
        backgroundColor: '#007AFF',
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
    },
    disabled: {
        opacity: 0.6,
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    label: {
        marginBottom: 10,
        fontSize: 15,
        fontWeight: '600',
        color: '#374151',
    },
    roleContainer: {
        flexDirection: 'row',
        gap: 10,
    },
    roleButton: {
        flex: 1,
        padding: 12,
        borderWidth: 1,
        borderColor: '#D1D5DB',
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
    roleActive: {
        backgroundColor: '#007AFF',
        borderColor: '#007AFF',
    },
    roleText: {
        color: '#333',
    },
    roleTextActive: {
        color: '#fff',
        fontWeight: 'bold',
    },
    linkText: {
        color: '#007AFF',
        textAlign: 'center',
        marginTop: 14,
        fontWeight: '600',
    },
});
