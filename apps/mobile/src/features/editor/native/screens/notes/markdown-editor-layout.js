import { StyleSheet, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'

import { MarkdownToolbar } from './markdown-toolbar'

export const MarkdownEditorLayout = ({ children, ...controlsProps }) => (
    <KeyboardAvoidingView behavior='padding' style={styles.layout}>
        <View style={styles.layout}>
            {children}
            <MarkdownToolbar {...controlsProps} />
        </View>
    </KeyboardAvoidingView>
)

const styles = StyleSheet.create({
    layout: {
        flex: 1
    }
})
