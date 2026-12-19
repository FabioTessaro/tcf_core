// GENERATED — do not edit; source: tcf_core/account/errors.py, tcf_core/audit/errors.py, tcf_core/auth/errors.py, tcf_core/launcher/errors.py, tcf_core/sdk/errors.py; generator: tcf_core.sdk.errors_export

import type { Messages } from "@shared/i18n";

/** The `errors.*` messages per language, keyed by error code (FE-I18N-006). */
export const errorMessages: Record<string, Messages> = {
  de: {
    errors: {
      core: {
        _generic: "Etwas ist schiefgelaufen. Versuchen Sie es später erneut.",
        account: {
          _generic: "Ihr Konto konnte nicht aktualisiert werden. Versuchen Sie es erneut.",
          language_unavailable: "Diese Sprache ist nicht verfügbar.",
          preference_invalid: "Ihre Einstellungen konnten nicht gespeichert werden.",
        },
        audit: {
          immutable: "Audit-Ereignisse können weder geändert noch gelöscht werden.",
        },
        auth: {
          _generic: "Die Anmeldung hat nicht funktioniert. Versuchen Sie es erneut.",
          account_locked:
            "Zu viele fehlgeschlagene Versuche. Versuchen Sie es in {minutes} Minuten erneut.",
          invalid_credentials: "E-Mail-Adresse oder Passwort ist falsch.",
          password_expired:
            "Ihr Passwort ist abgelaufen. Wir haben Ihnen eine E-Mail gesendet, um ein neues festzulegen.",
          password_too_weak: "Dieses Passwort ist zu leicht zu erraten. {hint}",
          reset_link_invalid:
            "Dieser Link ist abgelaufen oder wurde bereits verwendet. Fordern Sie einen neuen an.",
        },
        conflict:
          "Jemand anderes hat diesen Datensatz geändert. Laden Sie ihn neu und versuchen Sie es erneut.",
        field: {
          _generic: "Dieser Wert ist ungültig.",
          invalid_choice: "Wählen Sie eine der Optionen.",
          invalid_format: "Dieser Wert ist ungültig.",
          required: "Dieses Feld ist erforderlich.",
          too_large: "Verwenden Sie einen Wert von höchstens {limit}.",
          too_long: "Verwenden Sie höchstens {limit} Zeichen.",
          too_short: "Verwenden Sie mindestens {limit} Zeichen.",
          too_small: "Verwenden Sie einen Wert von mindestens {limit}.",
        },
        forbidden: "Sie sind dazu nicht berechtigt.",
        internal: "Etwas ist schiefgelaufen. Versuchen Sie es später erneut.",
        launcher: {
          _generic: "Die Apps konnten nicht geladen werden. Versuchen Sie es erneut.",
          app_unavailable: "Diese App ist nicht verfügbar.",
        },
        not_found: "Dieser Datensatz existiert nicht, oder Sie dürfen ihn nicht sehen.",
        rate_limited: "Zu viele Anfragen. Versuchen Sie es in {retry_after} Sekunden erneut.",
        session_expired: "Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.",
        validation_failed: "Einige Werte sind ungültig.",
      },
    },
  },
  en: {
    errors: {
      core: {
        _generic: "Something went wrong. Try again later.",
        account: {
          _generic: "Your account could not be updated. Try again.",
          language_unavailable: "This language is not available.",
          preference_invalid: "Your settings could not be saved.",
        },
        audit: {
          immutable: "Audit events cannot be changed or deleted.",
        },
        auth: {
          _generic: "Signing in did not work. Try again.",
          account_locked: "Too many failed attempts. Try again in {minutes} minutes.",
          invalid_credentials: "Email or password is incorrect.",
          password_expired: "Your password has expired. We sent you an email to choose a new one.",
          password_too_weak: "This password is too easy to guess. {hint}",
          reset_link_invalid: "This link has expired or was already used. Ask for a new one.",
        },
        conflict: "Someone else changed this record. Reload it and try again.",
        field: {
          _generic: "This value is not valid.",
          invalid_choice: "Choose one of the options.",
          invalid_format: "This value is not valid.",
          required: "This field is required.",
          too_large: "Use a value of at most {limit}.",
          too_long: "Use at most {limit} characters.",
          too_short: "Use at least {limit} characters.",
          too_small: "Use a value of at least {limit}.",
        },
        forbidden: "You are not allowed to do this.",
        internal: "Something went wrong. Try again later.",
        launcher: {
          _generic: "The apps could not be loaded. Try again.",
          app_unavailable: "This app is not available.",
        },
        not_found: "This record does not exist or you cannot see it.",
        rate_limited: "Too many requests. Try again in {retry_after} seconds.",
        session_expired: "Your session has expired. Sign in again.",
        validation_failed: "Some values are not valid.",
      },
    },
  },
  es: {
    errors: {
      core: {
        _generic: "Algo ha fallado. Inténtalo de nuevo más tarde.",
        account: {
          _generic: "No se ha podido actualizar tu cuenta. Inténtalo de nuevo.",
          language_unavailable: "Este idioma no está disponible.",
          preference_invalid: "No se han podido guardar tus ajustes.",
        },
        audit: {
          immutable: "Los eventos de auditoría no se pueden modificar ni eliminar.",
        },
        auth: {
          _generic: "No se ha podido iniciar sesión. Inténtalo de nuevo.",
          account_locked:
            "Demasiados intentos fallidos. Inténtalo de nuevo dentro de {minutes} minutos.",
          invalid_credentials: "El correo electrónico o la contraseña no son correctos.",
          password_expired:
            "Tu contraseña ha caducado. Te hemos enviado un correo para que elijas una nueva.",
          password_too_weak: "Esta contraseña es demasiado fácil de adivinar. {hint}",
          reset_link_invalid: "Este enlace ha caducado o ya se ha usado. Pide uno nuevo.",
        },
        conflict:
          "Otra persona ha modificado este registro. Vuelve a cargarlo e inténtalo de nuevo.",
        field: {
          _generic: "Este valor no es válido.",
          invalid_choice: "Elige una de las opciones.",
          invalid_format: "Este valor no es válido.",
          required: "Este campo es obligatorio.",
          too_large: "Usa un valor de {limit} como máximo.",
          too_long: "Usa como máximo {limit} caracteres.",
          too_short: "Usa al menos {limit} caracteres.",
          too_small: "Usa un valor de {limit} como mínimo.",
        },
        forbidden: "No tienes permiso para hacer esto.",
        internal: "Algo ha fallado. Inténtalo de nuevo más tarde.",
        launcher: {
          _generic: "No se han podido cargar las aplicaciones. Inténtalo de nuevo.",
          app_unavailable: "Esta aplicación no está disponible.",
        },
        not_found: "Este registro no existe o no tienes permiso para verlo.",
        rate_limited:
          "Demasiadas solicitudes. Inténtalo de nuevo dentro de {retry_after} segundos.",
        session_expired: "Tu sesión ha caducado. Vuelve a iniciar sesión.",
        validation_failed: "Algunos valores no son válidos.",
      },
    },
  },
  fr: {
    errors: {
      core: {
        _generic: "Une erreur s’est produite. Réessayez plus tard.",
        account: {
          _generic: "Votre compte n’a pas pu être mis à jour. Réessayez.",
          language_unavailable: "Cette langue n’est pas disponible.",
          preference_invalid: "Vos paramètres n’ont pas pu être enregistrés.",
        },
        audit: {
          immutable: "Les événements d’audit ne peuvent être ni modifiés ni supprimés.",
        },
        auth: {
          _generic: "La connexion a échoué. Réessayez.",
          account_locked: "Trop de tentatives infructueuses. Réessayez dans {minutes} minutes.",
          invalid_credentials: "Adresse e-mail ou mot de passe incorrect.",
          password_expired:
            "Votre mot de passe a expiré. Nous vous avons envoyé un e-mail pour en choisir un nouveau.",
          password_too_weak: "Ce mot de passe est trop facile à deviner. {hint}",
          reset_link_invalid: "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau.",
        },
        conflict: "Quelqu’un d’autre a modifié cet enregistrement. Rechargez-le et réessayez.",
        field: {
          _generic: "Cette valeur n’est pas valide.",
          invalid_choice: "Choisissez l’une des options.",
          invalid_format: "Cette valeur n’est pas valide.",
          required: "Ce champ est obligatoire.",
          too_large: "Utilisez une valeur de {limit} au maximum.",
          too_long: "Utilisez au maximum {limit} caractères.",
          too_short: "Utilisez au moins {limit} caractères.",
          too_small: "Utilisez une valeur d’au moins {limit}.",
        },
        forbidden: "Vous n’avez pas l’autorisation d’effectuer cette action.",
        internal: "Une erreur s’est produite. Réessayez plus tard.",
        launcher: {
          _generic: "Impossible de charger les applications. Réessayez.",
          app_unavailable: "Cette application n’est pas disponible.",
        },
        not_found:
          "Cet enregistrement n’existe pas, ou vous n’avez pas l’autorisation de le consulter.",
        rate_limited: "Trop de requêtes. Réessayez dans {retry_after} secondes.",
        session_expired: "Votre session a expiré. Reconnectez-vous.",
        validation_failed: "Certaines valeurs ne sont pas valides.",
      },
    },
  },
  it: {
    errors: {
      core: {
        _generic: "Si è verificato un errore. Riprova più tardi.",
        account: {
          _generic: "Non è stato possibile aggiornare il tuo account. Riprova.",
          language_unavailable: "Questa lingua non è disponibile.",
          preference_invalid: "Non è stato possibile salvare le tue impostazioni.",
        },
        audit: {
          immutable: "Gli eventi di audit non possono essere modificati né eliminati.",
        },
        auth: {
          _generic: "Accesso non riuscito. Riprova.",
          account_locked: "Troppi tentativi non riusciti. Riprova tra {minutes} minuti.",
          invalid_credentials: "Email o password non corretti.",
          password_expired:
            "La tua password è scaduta. Ti abbiamo inviato un’email per sceglierne una nuova.",
          password_too_weak: "Questa password è troppo facile da indovinare. {hint}",
          reset_link_invalid: "Questo link è scaduto o è già stato usato. Richiedine uno nuovo.",
        },
        conflict: "Qualcun altro ha modificato questo record. Ricaricalo e riprova.",
        field: {
          _generic: "Questo valore non è valido.",
          invalid_choice: "Scegli una delle opzioni.",
          invalid_format: "Questo valore non è valido.",
          required: "Questo campo è obbligatorio.",
          too_large: "Usa un valore non superiore a {limit}.",
          too_long: "Usa al massimo {limit} caratteri.",
          too_short: "Usa almeno {limit} caratteri.",
          too_small: "Usa un valore non inferiore a {limit}.",
        },
        forbidden: "Non hai l’autorizzazione per eseguire questa operazione.",
        internal: "Si è verificato un errore. Riprova più tardi.",
        launcher: {
          _generic: "Non è stato possibile caricare le app. Riprova.",
          app_unavailable: "Questa app non è disponibile.",
        },
        not_found: "Questo record non esiste oppure non hai l’autorizzazione per vederlo.",
        rate_limited: "Troppe richieste. Riprova tra {retry_after} secondi.",
        session_expired: "La sessione è scaduta. Accedi di nuovo.",
        validation_failed: "Alcuni valori non sono validi.",
      },
    },
  },
  ja: {
    errors: {
      core: {
        _generic: "問題が発生しました。しばらくしてからもう一度お試しください。",
        account: {
          _generic: "アカウントを更新できませんでした。もう一度お試しください。",
          language_unavailable: "この言語は利用できません。",
          preference_invalid: "設定を保存できませんでした。",
        },
        audit: {
          immutable: "監査イベントは変更も削除もできません。",
        },
        auth: {
          _generic: "ログインできませんでした。もう一度お試しください。",
          account_locked: "失敗した回数が多すぎます。{minutes} 分後にもう一度お試しください。",
          invalid_credentials: "メールアドレスまたはパスワードが正しくありません。",
          password_expired:
            "パスワードの有効期限が切れています。新しいパスワードを設定するためのメールをお送りしました。",
          password_too_weak: "このパスワードは推測されやすすぎます。{hint}",
          reset_link_invalid:
            "このリンクは有効期限が切れているか、すでに使用されています。新しいリンクをリクエストしてください。",
        },
        conflict:
          "このレコードは他のユーザーによって変更されました。再読み込みしてからもう一度お試しください。",
        field: {
          _generic: "この値は無効です。",
          invalid_choice: "選択肢から1つ選んでください。",
          invalid_format: "この値は無効です。",
          required: "この項目は必須です。",
          too_large: "{limit} 以下の値を入力してください。",
          too_long: "{limit} 文字以内で入力してください。",
          too_short: "{limit} 文字以上で入力してください。",
          too_small: "{limit} 以上の値を入力してください。",
        },
        forbidden: "この操作を行う権限がありません。",
        internal: "問題が発生しました。しばらくしてからもう一度お試しください。",
        launcher: {
          _generic: "アプリを読み込めませんでした。もう一度お試しください。",
          app_unavailable: "このアプリは利用できません。",
        },
        not_found: "このレコードは存在しないか、閲覧する権限がありません。",
        rate_limited: "リクエストが多すぎます。{retry_after} 秒後にもう一度お試しください。",
        session_expired: "セッションの有効期限が切れました。もう一度ログインしてください。",
        validation_failed: "一部の値が無効です。",
      },
    },
  },
  zh: {
    errors: {
      core: {
        _generic: "出现了问题。请稍后重试。",
        account: {
          _generic: "无法更新您的账户。请重试。",
          language_unavailable: "此语言不可用。",
          preference_invalid: "无法保存您的设置。",
        },
        audit: {
          immutable: "审计事件不能修改或删除。",
        },
        auth: {
          _generic: "登录失败。请重试。",
          account_locked: "失败次数过多。请在 {minutes} 分钟后重试。",
          invalid_credentials: "电子邮箱或密码不正确。",
          password_expired: "您的密码已过期。我们已向您发送一封电子邮件，用于设置新密码。",
          password_too_weak: "此密码太容易被猜到。{hint}",
          reset_link_invalid: "此链接已过期或已被使用。请重新申请一个。",
        },
        conflict: "此记录已被其他人更改。请重新加载后重试。",
        field: {
          _generic: "此值无效。",
          invalid_choice: "请选择其中一个选项。",
          invalid_format: "此值无效。",
          required: "此项为必填项。",
          too_large: "请输入不大于 {limit} 的值。",
          too_long: "最多输入 {limit} 个字符。",
          too_short: "至少输入 {limit} 个字符。",
          too_small: "请输入不小于 {limit} 的值。",
        },
        forbidden: "您无权执行此操作。",
        internal: "出现了问题。请稍后重试。",
        launcher: {
          _generic: "无法加载应用。请重试。",
          app_unavailable: "此应用不可用。",
        },
        not_found: "此记录不存在，或您无权查看。",
        rate_limited: "请求过多。请在 {retry_after} 秒后重试。",
        session_expired: "您的会话已过期。请重新登录。",
        validation_failed: "部分值无效。",
      },
    },
  },
};
