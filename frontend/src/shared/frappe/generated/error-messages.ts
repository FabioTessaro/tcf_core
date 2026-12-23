// GENERATED — do not edit; source: tcf_core/account/errors.py, tcf_core/audit/errors.py, tcf_core/auth/errors.py, tcf_core/classification/errors.py, tcf_core/files/errors.py, tcf_core/integration/errors.py, tcf_core/launcher/errors.py, tcf_core/party/errors.py, tcf_core/privacy/errors.py, tcf_core/records/errors.py, tcf_core/sdk/errors.py; generator: tcf_core.sdk.errors_export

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
        classification: {
          authorisation_duplicate:
            "Dieser Benutzer hat in diesem Zeitraum bereits eine Berechtigung für diese Stufe.",
          authorisation_not_needed:
            "Die Klassifizierungsstufe {level} erfordert keine Berechtigung.",
          below_default:
            "{level} liegt unter der Mindestklassifizierung dieses Datensatzes, {minimum}.",
          code_immutable: "Ein Code kann nach dem Anlegen nicht mehr geändert werden.",
          code_invalid:
            "Verwenden Sie Kleinbuchstaben, Ziffern und Unterstriche, beginnend mit einem Buchstaben.",
          not_authorised: "Sie sind für die Klassifizierungsstufe {level} nicht berechtigt.",
          validity_invalid: "Das Enddatum darf nicht vor dem Startdatum liegen.",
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
        files: {
          checksum_mismatch:
            "Der Inhalt der Datei stimmt nicht mit dem Hochgeladenen überein. Laden Sie sie erneut hoch.",
          class_not_allowed:
            "Als {level} eingestufte Dateien können nicht in {storage_class} gespeichert werden.",
          class_unknown: "Es gibt keine Speicherklasse {storage_class}.",
          immutable:
            "Diese Datei kann nicht geändert werden: Laden Sie stattdessen eine neue hoch.",
          infected: "Die Datei enthält einen Virus und kann nicht geöffnet werden.",
          large_file: "Laden Sie diese Datei in Teilen hoch.",
          not_direct: "Laden Sie diese Datei in einer einzigen Anfrage hoch.",
          not_scannable:
            "Die Datei ist zu groß für die Virenprüfung und kann nicht geöffnet werden.",
          policy_loosened:
            "Die Einstellungen dürfen die Dateirichtlinie {policy} nur verschärfen, nicht lockern.",
          policy_unknown: "Es gibt keine Dateirichtlinie {policy}.",
          privacy_fixed: "Ob eine Datei öffentlich ist, hängt davon ab, wo sie angehängt ist.",
          scan_pending: "Die Datei wird auf Viren geprüft. Versuchen Sie es gleich noch einmal.",
          store_not_configured:
            "Der Dateispeicher ist nicht verfügbar. Versuchen Sie es später erneut.",
          too_large: "Die Datei ist zu groß: höchstens {limit}.",
          transfer_incomplete: "Einige Teile der Datei wurden noch nicht hochgeladen.",
          transfer_not_found: "Dieser Upload existiert nicht oder ist abgelaufen.",
          type_not_allowed: "Dateien vom Typ {content_type} können hier nicht hinzugefügt werden.",
        },
        forbidden: "Sie sind dazu nicht berechtigt.",
        integration: {
          idempotency_key_invalid: "Verwenden Sie einen Idempotency-Key mit höchstens 200 Zeichen.",
          idempotency_key_reused:
            "Dieser Idempotency-Key wurde bereits für eine andere Anfrage verwendet.",
          scope_invalid:
            "{scope} ist kein Bereich: Verwenden Sie <resource>:read oder <resource>:write.",
          scope_missing: "Diesem Client ist der Bereich {scope} nicht gewährt.",
          service_user_not_external:
            "Das Dienstkonto muss ein Website-Benutzer ohne Desk-Zugriff sein.",
          service_user_party:
            "Das Dienstkonto muss Mitglied dieser Partei und keiner anderen sein.",
        },
        internal: "Etwas ist schiefgelaufen. Versuchen Sie es später erneut.",
        launcher: {
          _generic: "Die Apps konnten nicht geladen werden. Versuchen Sie es erneut.",
          app_unavailable: "Diese App ist nicht verfügbar.",
        },
        not_found: "Dieser Datensatz existiert nicht, oder Sie dürfen ihn nicht sehen.",
        party: {
          code_immutable: "Ein Code kann nach dem Anlegen nicht mehr geändert werden.",
          code_invalid:
            "Verwenden Sie Kleinbuchstaben, Ziffern und Unterstriche, beginnend mit einem Buchstaben.",
          identifier_invalid: "{value} ist keine gültige {identifier_type}.",
          member_desk_access: "Mitglieder einer Partei dürfen keinen Desk-Zugriff haben.",
          member_duplicate: "Dieser Benutzer ist bereits Mitglied dieser Partei.",
          member_not_external: "Nur Website-Benutzer können Mitglieder einer Partei sein.",
          parent_cycle:
            "Eine Partei kann weder direkt noch über andere ihre eigene übergeordnete Partei sein.",
          pattern_invalid: "Das Prüfmuster ist kein gültiger regulärer Ausdruck.",
          type_inactive: "Der Parteityp {party_type} ist nicht aktiv.",
          validity_invalid: "Das Enddatum darf nicht vor dem Startdatum liegen.",
        },
        privacy: {
          already_restricted: "Die Verarbeitung der Daten dieser Person ist bereits eingeschränkt.",
          last_system_manager:
            "Dies ist der letzte aktive System Manager: Geben Sie die Rolle zuerst jemand anderem.",
          not_restricted: "Die Verarbeitung der Daten dieser Person ist nicht eingeschränkt.",
          notice_required:
            "Teilen Sie der Person mit, dass die Einschränkung aufgehoben wird, bevor Sie sie aufheben.",
          restricted:
            "Die Verarbeitung der Daten dieser Person ist eingeschränkt: Der Datensatz kann nur gelesen werden.",
          standard_account: "Die Konten Administrator und Guest können nicht gelöscht werden.",
          subject_not_found: "Diese Person gibt es nicht.",
        },
        rate_limited: "Zu viele Anfragen. Versuchen Sie es in {retry_after} Sekunden erneut.",
        records: {
          code_invalid:
            "Verwenden Sie Kleinbuchstaben, Ziffern und Bindestriche, beginnend mit einem Buchstaben.",
          declared_record:
            "Dies ist ein kontrollierter Datensatz: Er kann nicht gelöscht, sondern nur nach Ablauf der Aufbewahrungsfrist ausgesondert werden.",
          hold_active: "Heben Sie diese Sperre auf, bevor Sie sie löschen.",
          hold_period_invalid: "Das Enddatum darf nicht vor dem Startdatum liegen.",
          hold_released: "Eine aufgehobene Sperre kann nicht geändert werden.",
          hold_scope_incomplete: "Geben Sie an, welche Datensätze diese Sperre umfasst.",
          legal_hold:
            "Dieser Datensatz unterliegt einer rechtlichen Sperre: Er kann weder geändert noch gelöscht werden.",
          period_required:
            "Geben Sie eine Aufbewahrungsfrist von mindestens einem Jahr oder Monat an oder bewahren Sie dauerhaft auf.",
        },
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
        classification: {
          authorisation_duplicate:
            "This user already holds an authorisation for this level in that period.",
          authorisation_not_needed:
            "The classification level {level} does not require an authorisation.",
          below_default: "{level} is below this record's minimum classification, {minimum}.",
          code_immutable: "A code cannot be changed once it is created.",
          code_invalid: "Use lowercase letters, digits and underscores, starting with a letter.",
          not_authorised: "You are not authorised for the classification level {level}.",
          validity_invalid: "The end date cannot be before the start date.",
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
        files: {
          checksum_mismatch: "The file's contents do not match what was uploaded. Upload it again.",
          class_not_allowed: "Files classified {level} cannot be stored in {storage_class}.",
          class_unknown: "There is no storage class {storage_class}.",
          immutable: "This file cannot be changed: upload a new one instead.",
          infected: "The file contains a virus and cannot be opened.",
          large_file: "Upload this file in parts.",
          not_direct: "Upload this file in one request.",
          not_scannable: "The file is too large to be checked for viruses and cannot be opened.",
          policy_loosened: "Settings may only tighten the file policy {policy}, not loosen it.",
          policy_unknown: "There is no file policy {policy}.",
          privacy_fixed: "Whether a file is public is decided by where it is attached.",
          scan_pending: "The file is being checked for viruses. Try again shortly.",
          store_not_configured: "File storage is not available. Try again later.",
          too_large: "The file is too large: use at most {limit}.",
          transfer_incomplete: "Some parts of the file have not been uploaded yet.",
          transfer_not_found: "This upload does not exist or has expired.",
          type_not_allowed: "Files of type {content_type} cannot be added here.",
        },
        forbidden: "You are not allowed to do this.",
        integration: {
          idempotency_key_invalid: "Use an Idempotency-Key of at most 200 characters.",
          idempotency_key_reused: "This Idempotency-Key was already used for a different request.",
          scope_invalid: "{scope} is not a scope: use <resource>:read or <resource>:write.",
          scope_missing: "This client is not granted the scope {scope}.",
          service_user_not_external:
            "The service account must be a Website User without Desk access.",
          service_user_party: "The service account must be a member of this party and of no other.",
        },
        internal: "Something went wrong. Try again later.",
        launcher: {
          _generic: "The apps could not be loaded. Try again.",
          app_unavailable: "This app is not available.",
        },
        not_found: "This record does not exist or you cannot see it.",
        party: {
          code_immutable: "A code cannot be changed once it is created.",
          code_invalid: "Use lowercase letters, digits and underscores, starting with a letter.",
          identifier_invalid: "{value} is not a valid {identifier_type}.",
          member_desk_access: "Members of a party cannot have Desk access.",
          member_duplicate: "This user is already a member of this party.",
          member_not_external: "Only website users can be members of a party.",
          parent_cycle: "A party cannot be its own parent, directly or through others.",
          pattern_invalid: "The validation pattern is not a valid regular expression.",
          type_inactive: "The party type {party_type} is not active.",
          validity_invalid: "The end date cannot be before the start date.",
        },
        privacy: {
          already_restricted: "Processing of this person's data is already restricted.",
          last_system_manager:
            "This is the last enabled System Manager: give the role to someone else first.",
          not_restricted: "Processing of this person's data is not restricted.",
          notice_required: "Tell the person that the restriction will be lifted before lifting it.",
          restricted:
            "Processing of this person's data is restricted: the record can only be read.",
          standard_account: "The Administrator and Guest accounts cannot be erased.",
          subject_not_found: "No such person.",
        },
        rate_limited: "Too many requests. Try again in {retry_after} seconds.",
        records: {
          code_invalid: "Use lowercase letters, digits and hyphens, starting with a letter.",
          declared_record:
            "This is a controlled record: it cannot be deleted, only disposed of when its retention period ends.",
          hold_active: "Release this hold before deleting it.",
          hold_period_invalid: "The end date cannot be before the start date.",
          hold_released: "A released hold cannot be changed.",
          hold_scope_incomplete: "Say which records this hold covers.",
          legal_hold: "This record is under legal hold: it cannot be changed or deleted.",
          period_required:
            "Give a retention period of at least one year or month, or keep it permanently.",
        },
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
        classification: {
          authorisation_duplicate:
            "Este usuario ya tiene una autorización para este nivel en ese periodo.",
          authorisation_not_needed: "El nivel de clasificación {level} no requiere autorización.",
          below_default:
            "{level} es inferior a la clasificación mínima de este registro, {minimum}.",
          code_immutable: "Un código no se puede cambiar una vez creado.",
          code_invalid: "Usa letras minúsculas, dígitos y guiones bajos, empezando por una letra.",
          not_authorised: "No tienes autorización para el nivel de clasificación {level}.",
          validity_invalid: "La fecha de fin no puede ser anterior a la fecha de inicio.",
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
        files: {
          checksum_mismatch:
            "El contenido del archivo no coincide con lo que se subió. Súbelo de nuevo.",
          class_not_allowed:
            "Los archivos clasificados como {level} no se pueden almacenar en {storage_class}.",
          class_unknown: "No existe la clase de almacenamiento {storage_class}.",
          immutable: "Este archivo no se puede modificar: sube uno nuevo.",
          infected: "El archivo contiene un virus y no se puede abrir.",
          large_file: "Sube este archivo por partes.",
          not_direct: "Sube este archivo en una sola solicitud.",
          not_scannable:
            "El archivo es demasiado grande para comprobar si tiene virus y no se puede abrir.",
          policy_loosened:
            "La configuración solo puede endurecer la política de archivos {policy}, no relajarla.",
          policy_unknown: "No existe la política de archivos {policy}.",
          privacy_fixed: "Que un archivo sea público depende de dónde está adjunto.",
          scan_pending:
            "Se está comprobando si el archivo tiene virus. Inténtalo de nuevo en breve.",
          store_not_configured:
            "El almacenamiento de archivos no está disponible. Inténtalo más tarde.",
          too_large: "El archivo es demasiado grande: como máximo {limit}.",
          transfer_incomplete: "Algunas partes del archivo aún no se han subido.",
          transfer_not_found: "Esta subida no existe o ha caducado.",
          type_not_allowed: "Aquí no se pueden añadir archivos de tipo {content_type}.",
        },
        forbidden: "No tienes permiso para hacer esto.",
        integration: {
          idempotency_key_invalid: "Use una Idempotency-Key de 200 caracteres como máximo.",
          idempotency_key_reused: "Esta Idempotency-Key ya se usó para una solicitud diferente.",
          scope_invalid: "{scope} no es un ámbito: use <resource>:read o <resource>:write.",
          scope_missing: "A este cliente no se le ha concedido el ámbito {scope}.",
          service_user_not_external:
            "La cuenta de servicio debe ser un usuario del sitio web sin acceso a Desk.",
          service_user_party:
            "La cuenta de servicio debe ser miembro de esta parte y de ninguna otra.",
        },
        internal: "Algo ha fallado. Inténtalo de nuevo más tarde.",
        launcher: {
          _generic: "No se han podido cargar las aplicaciones. Inténtalo de nuevo.",
          app_unavailable: "Esta aplicación no está disponible.",
        },
        not_found: "Este registro no existe o no tienes permiso para verlo.",
        party: {
          code_immutable: "Un código no se puede cambiar una vez creado.",
          code_invalid: "Usa letras minúsculas, dígitos y guiones bajos, empezando por una letra.",
          identifier_invalid: "{value} no es un {identifier_type} válido.",
          member_desk_access: "Los miembros de una parte no pueden tener acceso al Desk.",
          member_duplicate: "Este usuario ya es miembro de esta parte.",
          member_not_external: "Solo los usuarios del sitio web pueden ser miembros de una parte.",
          parent_cycle:
            "Una parte no puede ser su propia matriz, ni directamente ni a través de otras.",
          pattern_invalid: "El patrón de validación no es una expresión regular válida.",
          type_inactive: "El tipo de parte {party_type} no está activo.",
          validity_invalid: "La fecha de fin no puede ser anterior a la fecha de inicio.",
        },
        privacy: {
          already_restricted: "El tratamiento de los datos de esta persona ya está limitado.",
          last_system_manager:
            "Es el último System Manager activo: asigne antes el rol a otra persona.",
          not_restricted: "El tratamiento de los datos de esta persona no está limitado.",
          notice_required:
            "Informe a la persona de que se levantará la limitación antes de levantarla.",
          restricted:
            "El tratamiento de los datos de esta persona está limitado: el registro solo se puede leer.",
          standard_account: "Las cuentas Administrator y Guest no se pueden borrar.",
          subject_not_found: "No existe esa persona.",
        },
        rate_limited:
          "Demasiadas solicitudes. Inténtalo de nuevo dentro de {retry_after} segundos.",
        records: {
          code_invalid: "Usa letras minúsculas, dígitos y guiones, empezando por una letra.",
          declared_record:
            "Es un registro controlado: no se puede eliminar, solo eliminar definitivamente al terminar su periodo de conservación.",
          hold_active: "Levanta esta retención antes de eliminarla.",
          hold_period_invalid: "La fecha de fin no puede ser anterior a la fecha de inicio.",
          hold_released: "Una retención levantada no se puede modificar.",
          hold_scope_incomplete: "Indica qué registros cubre esta retención.",
          legal_hold: "Este registro está bajo retención legal: no se puede modificar ni eliminar.",
          period_required:
            "Indica un periodo de conservación de al menos un año o un mes, o consérvalo de forma permanente.",
        },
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
        classification: {
          authorisation_duplicate:
            "Cet utilisateur détient déjà une autorisation pour ce niveau sur cette période.",
          authorisation_not_needed:
            "Le niveau de classification {level} ne nécessite pas d'autorisation.",
          below_default:
            "{level} est inférieur à la classification minimale de cet enregistrement, {minimum}.",
          code_immutable: "Un code ne peut plus être modifié une fois créé.",
          code_invalid:
            "Utilisez des lettres minuscules, des chiffres et des tirets bas, en commençant par une lettre.",
          not_authorised: "Vous n'êtes pas autorisé pour le niveau de classification {level}.",
          validity_invalid: "La date de fin ne peut pas précéder la date de début.",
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
        files: {
          checksum_mismatch:
            "Le contenu du fichier ne correspond pas à ce qui a été téléversé. Téléversez-le à nouveau.",
          class_not_allowed:
            "Les fichiers classés {level} ne peuvent pas être stockés dans {storage_class}.",
          class_unknown: "La classe de stockage {storage_class} n'existe pas.",
          immutable: "Ce fichier ne peut pas être modifié : téléversez-en un nouveau.",
          infected: "Le fichier contient un virus et ne peut pas être ouvert.",
          large_file: "Téléversez ce fichier en plusieurs parties.",
          not_direct: "Téléversez ce fichier en une seule requête.",
          not_scannable:
            "Le fichier est trop volumineux pour être analysé et ne peut pas être ouvert.",
          policy_loosened:
            "Les paramètres peuvent seulement renforcer la règle de fichiers {policy}, pas l'assouplir.",
          policy_unknown: "La règle de fichiers {policy} n'existe pas.",
          privacy_fixed: "Le caractère public d'un fichier dépend de l'endroit où il est joint.",
          scan_pending: "Le fichier est en cours d'analyse antivirus. Réessayez dans un instant.",
          store_not_configured:
            "Le stockage des fichiers n'est pas disponible. Réessayez plus tard.",
          too_large: "Le fichier est trop volumineux : {limit} au maximum.",
          transfer_incomplete: "Certaines parties du fichier n'ont pas encore été téléversées.",
          transfer_not_found: "Ce téléversement n'existe pas ou a expiré.",
          type_not_allowed: "Les fichiers de type {content_type} ne peuvent pas être ajoutés ici.",
        },
        forbidden: "Vous n’avez pas l’autorisation d’effectuer cette action.",
        integration: {
          idempotency_key_invalid: "Utilisez une Idempotency-Key de 200 caractères au maximum.",
          idempotency_key_reused:
            "Cette Idempotency-Key a déjà été utilisée pour une autre requête.",
          scope_invalid:
            "{scope} n'est pas une portée : utilisez <resource>:read ou <resource>:write.",
          scope_missing: "La portée {scope} n'est pas accordée à ce client.",
          service_user_not_external:
            "Le compte de service doit être un utilisateur du site web sans accès à Desk.",
          service_user_party: "Le compte de service doit être membre de ce tiers et d'aucun autre.",
        },
        internal: "Une erreur s’est produite. Réessayez plus tard.",
        launcher: {
          _generic: "Impossible de charger les applications. Réessayez.",
          app_unavailable: "Cette application n’est pas disponible.",
        },
        not_found:
          "Cet enregistrement n’existe pas, ou vous n’avez pas l’autorisation de le consulter.",
        party: {
          code_immutable: "Un code ne peut plus être modifié une fois créé.",
          code_invalid:
            "Utilisez des lettres minuscules, des chiffres et des tirets bas, en commençant par une lettre.",
          identifier_invalid: "{value} n'est pas un {identifier_type} valide.",
          member_desk_access: "Les membres d'une partie ne peuvent pas avoir accès au Desk.",
          member_duplicate: "Cet utilisateur est déjà membre de cette partie.",
          member_not_external:
            "Seuls les utilisateurs du site web peuvent être membres d'une partie.",
          parent_cycle:
            "Une partie ne peut pas être son propre parent, directement ou par l'intermédiaire d'autres.",
          pattern_invalid: "Le motif de validation n'est pas une expression régulière valide.",
          type_inactive: "Le type de partie {party_type} n'est pas actif.",
          validity_invalid: "La date de fin ne peut pas précéder la date de début.",
        },
        privacy: {
          already_restricted: "Le traitement des données de cette personne est déjà limité.",
          last_system_manager:
            "C'est le dernier System Manager actif : attribuez d'abord le rôle à quelqu'un d'autre.",
          not_restricted: "Le traitement des données de cette personne n'est pas limité.",
          notice_required:
            "Informez la personne que la limitation va être levée avant de la lever.",
          restricted:
            "Le traitement des données de cette personne est limité : l'enregistrement ne peut être que consulté.",
          standard_account: "Les comptes Administrator et Guest ne peuvent pas être effacés.",
          subject_not_found: "Cette personne n'existe pas.",
        },
        rate_limited: "Trop de requêtes. Réessayez dans {retry_after} secondes.",
        records: {
          code_invalid:
            "Utilisez des lettres minuscules, des chiffres et des tirets, en commençant par une lettre.",
          declared_record:
            "Il s'agit d'un enregistrement contrôlé : il ne peut pas être supprimé, seulement éliminé à la fin de sa durée de conservation.",
          hold_active: "Levez ce gel avant de le supprimer.",
          hold_period_invalid: "La date de fin ne peut pas précéder la date de début.",
          hold_released: "Un gel levé ne peut pas être modifié.",
          hold_scope_incomplete: "Indiquez les enregistrements couverts par ce gel.",
          legal_hold:
            "Cet enregistrement fait l'objet d'un gel juridique : il ne peut être ni modifié ni supprimé.",
          period_required:
            "Indiquez une durée de conservation d'au moins un an ou un mois, ou conservez-le de façon permanente.",
        },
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
        classification: {
          authorisation_duplicate:
            "Questo utente ha già un'autorizzazione per questo livello in quel periodo.",
          authorisation_not_needed:
            "Il livello di classificazione {level} non richiede un'autorizzazione.",
          below_default:
            "{level} è inferiore alla classificazione minima di questo record, {minimum}.",
          code_immutable: "Un codice non può essere modificato dopo la creazione.",
          code_invalid: "Usa lettere minuscole, cifre e trattini bassi, iniziando con una lettera.",
          not_authorised: "Non sei autorizzato per il livello di classificazione {level}.",
          validity_invalid: "La data di fine non può precedere la data di inizio.",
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
        files: {
          checksum_mismatch:
            "Il contenuto del file non corrisponde a quanto caricato. Caricalo di nuovo.",
          class_not_allowed:
            "I file classificati {level} non possono essere archiviati in {storage_class}.",
          class_unknown: "La classe di archiviazione {storage_class} non esiste.",
          immutable: "Questo file non può essere modificato: caricane uno nuovo.",
          infected: "Il file contiene un virus e non può essere aperto.",
          large_file: "Carica questo file in più parti.",
          not_direct: "Carica questo file in un'unica richiesta.",
          not_scannable:
            "Il file è troppo grande per il controllo antivirus e non può essere aperto.",
          policy_loosened:
            "Le impostazioni possono solo restringere la policy dei file {policy}, non allentarla.",
          policy_unknown: "La policy dei file {policy} non esiste.",
          privacy_fixed: "Se un file è pubblico dipende da dove è allegato.",
          scan_pending: "È in corso il controllo antivirus del file. Riprova tra poco.",
          store_not_configured: "L'archiviazione dei file non è disponibile. Riprova più tardi.",
          too_large: "Il file è troppo grande: al massimo {limit}.",
          transfer_incomplete: "Alcune parti del file non sono ancora state caricate.",
          transfer_not_found: "Questo caricamento non esiste o è scaduto.",
          type_not_allowed: "Qui non è possibile aggiungere file di tipo {content_type}.",
        },
        forbidden: "Non hai l’autorizzazione per eseguire questa operazione.",
        integration: {
          idempotency_key_invalid: "Usa una Idempotency-Key di al massimo 200 caratteri.",
          idempotency_key_reused:
            "Questa Idempotency-Key è già stata usata per una richiesta diversa.",
          scope_invalid: "{scope} non è un ambito: usa <resource>:read o <resource>:write.",
          scope_missing: "A questo client non è concesso l'ambito {scope}.",
          service_user_not_external:
            "L'account di servizio deve essere un utente del sito web senza accesso a Desk.",
          service_user_party:
            "L'account di servizio deve essere membro di questa controparte e di nessun'altra.",
        },
        internal: "Si è verificato un errore. Riprova più tardi.",
        launcher: {
          _generic: "Non è stato possibile caricare le app. Riprova.",
          app_unavailable: "Questa app non è disponibile.",
        },
        not_found: "Questo record non esiste oppure non hai l’autorizzazione per vederlo.",
        party: {
          code_immutable: "Un codice non può essere modificato dopo la creazione.",
          code_invalid: "Usa lettere minuscole, cifre e trattini bassi, iniziando con una lettera.",
          identifier_invalid: "{value} non è un {identifier_type} valido.",
          member_desk_access: "I membri di una parte non possono avere accesso al Desk.",
          member_duplicate: "Questo utente è già membro di questa parte.",
          member_not_external: "Solo gli utenti del sito web possono essere membri di una parte.",
          parent_cycle:
            "Una parte non può essere padre di sé stessa, direttamente o tramite altre.",
          pattern_invalid: "Il modello di convalida non è un'espressione regolare valida.",
          type_inactive: "Il tipo di parte {party_type} non è attivo.",
          validity_invalid: "La data di fine non può precedere la data di inizio.",
        },
        privacy: {
          already_restricted: "Il trattamento dei dati di questa persona è già limitato.",
          last_system_manager:
            "È l'ultimo System Manager attivo: assegna prima il ruolo a qualcun altro.",
          not_restricted: "Il trattamento dei dati di questa persona non è limitato.",
          notice_required:
            "Informa la persona che la limitazione sarà revocata prima di revocarla.",
          restricted:
            "Il trattamento dei dati di questa persona è limitato: il record può essere solo letto.",
          standard_account: "Gli account Administrator e Guest non possono essere cancellati.",
          subject_not_found: "Persona non trovata.",
        },
        rate_limited: "Troppe richieste. Riprova tra {retry_after} secondi.",
        records: {
          code_invalid: "Usa lettere minuscole, cifre e trattini, iniziando con una lettera.",
          declared_record:
            "Questo è un record controllato: non può essere eliminato, solo smaltito al termine del periodo di conservazione.",
          hold_active: "Revoca questo blocco prima di eliminarlo.",
          hold_period_invalid: "La data di fine non può precedere la data di inizio.",
          hold_released: "Un blocco revocato non può essere modificato.",
          hold_scope_incomplete: "Indica quali record copre questo blocco.",
          legal_hold:
            "Questo record è soggetto a blocco legale: non può essere modificato né eliminato.",
          period_required:
            "Indica un periodo di conservazione di almeno un anno o un mese, oppure conservalo per sempre.",
        },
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
        classification: {
          authorisation_duplicate: "このユーザーはその期間、このレベルの権限を既に持っています。",
          authorisation_not_needed: "分類レベル {level} には権限付与は不要です。",
          below_default: "{level} はこのレコードの最低分類 {minimum} を下回っています。",
          code_immutable: "コードは作成後に変更できません。",
          code_invalid: "英小文字、数字、アンダースコアを使用し、英字で始めてください。",
          not_authorised: "分類レベル {level} の権限がありません。",
          validity_invalid: "終了日を開始日より前にすることはできません。",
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
        files: {
          checksum_mismatch:
            "ファイルの内容がアップロードされたものと一致しません。もう一度アップロードしてください。",
          class_not_allowed: "{level} に分類されたファイルは {storage_class} に保存できません。",
          class_unknown: "ストレージクラス {storage_class} は存在しません。",
          immutable: "このファイルは変更できません。新しいファイルをアップロードしてください。",
          infected: "ファイルにウイルスが含まれているため、開けません。",
          large_file: "このファイルは分割してアップロードしてください。",
          not_direct: "このファイルは一度にアップロードしてください。",
          not_scannable: "ファイルが大きすぎてウイルス検査ができないため、開けません。",
          policy_loosened:
            "設定ではファイルポリシー {policy} を厳しくすることしかできず、緩めることはできません。",
          policy_unknown: "ファイルポリシー {policy} は存在しません。",
          privacy_fixed: "ファイルを公開するかどうかは、添付先によって決まります。",
          scan_pending: "ファイルのウイルス検査中です。しばらくしてからもう一度お試しください。",
          store_not_configured: "ファイルストレージを利用できません。後でもう一度お試しください。",
          too_large: "ファイルが大きすぎます。{limit} 以下にしてください。",
          transfer_incomplete: "ファイルの一部がまだアップロードされていません。",
          transfer_not_found: "このアップロードは存在しないか、期限切れです。",
          type_not_allowed: "{content_type} 形式のファイルはここに追加できません。",
        },
        forbidden: "この操作を行う権限がありません。",
        integration: {
          idempotency_key_invalid: "Idempotency-Key は 200 文字以内にしてください。",
          idempotency_key_reused: "この Idempotency-Key は別のリクエストですでに使用されています。",
          scope_invalid:
            "{scope} はスコープではありません。<resource>:read または <resource>:write を使用してください。",
          scope_missing: "このクライアントにはスコープ {scope} が付与されていません。",
          service_user_not_external:
            "サービスアカウントは、Desk にアクセスできないウェブサイトユーザーである必要があります。",
          service_user_party:
            "サービスアカウントは、この取引先のメンバーであり、他の取引先のメンバーであってはなりません。",
        },
        internal: "問題が発生しました。しばらくしてからもう一度お試しください。",
        launcher: {
          _generic: "アプリを読み込めませんでした。もう一度お試しください。",
          app_unavailable: "このアプリは利用できません。",
        },
        not_found: "このレコードは存在しないか、閲覧する権限がありません。",
        party: {
          code_immutable: "コードは作成後に変更できません。",
          code_invalid: "英小文字、数字、アンダースコアを使用し、英字で始めてください。",
          identifier_invalid: "{value} は有効な {identifier_type} ではありません。",
          member_desk_access: "パーティーのメンバーはデスクにアクセスできません。",
          member_duplicate: "このユーザーは既にこのパーティーのメンバーです。",
          member_not_external: "パーティーのメンバーになれるのはウェブサイトユーザーのみです。",
          parent_cycle: "パーティーは、直接的にも間接的にも自身の親にはなれません。",
          pattern_invalid: "検証パターンが有効な正規表現ではありません。",
          type_inactive: "パーティー種別 {party_type} は有効ではありません。",
          validity_invalid: "終了日を開始日より前にすることはできません。",
        },
        privacy: {
          already_restricted: "この人物のデータの処理はすでに制限されています。",
          last_system_manager:
            "有効な System Manager はこのアカウントだけです。先に別の人にロールを付与してください。",
          not_restricted: "この人物のデータの処理は制限されていません。",
          notice_required: "制限を解除する前に、解除することを本人に通知してください。",
          restricted: "この人物のデータの処理は制限されています。このレコードは閲覧のみ可能です。",
          standard_account: "Administrator と Guest のアカウントは消去できません。",
          subject_not_found: "該当する人物はいません。",
        },
        rate_limited: "リクエストが多すぎます。{retry_after} 秒後にもう一度お試しください。",
        records: {
          code_invalid: "英小文字、数字、ハイフンを使い、先頭は英字にしてください。",
          declared_record:
            "これは管理対象レコードです。削除できません。保存期間の終了時に廃棄されます。",
          hold_active: "削除する前に、この保全を解除してください。",
          hold_period_invalid: "終了日を開始日より前にすることはできません。",
          hold_released: "解除された保全は変更できません。",
          hold_scope_incomplete: "この保全の対象となるレコードを指定してください。",
          legal_hold: "このレコードは法的保全の対象です。変更も削除もできません。",
          period_required: "保存期間を1年または1か月以上で指定するか、永久保存にしてください。",
        },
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
        classification: {
          authorisation_duplicate: "该用户在此期间已拥有此密级的授权。",
          authorisation_not_needed: "密级 {level} 不需要授权。",
          below_default: "{level} 低于此记录的最低密级 {minimum}。",
          code_immutable: "代码创建后无法更改。",
          code_invalid: "请使用小写字母、数字和下划线，并以字母开头。",
          not_authorised: "您没有密级 {level} 的授权。",
          validity_invalid: "结束日期不能早于开始日期。",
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
        files: {
          checksum_mismatch: "文件内容与上传的内容不一致。请重新上传。",
          class_not_allowed: "密级为 {level} 的文件不能存储在 {storage_class} 中。",
          class_unknown: "不存在存储类别 {storage_class}。",
          immutable: "此文件无法更改：请上传新文件。",
          infected: "文件包含病毒，无法打开。",
          large_file: "请分段上传此文件。",
          not_direct: "请一次性上传此文件。",
          not_scannable: "文件过大，无法进行病毒检查，因此无法打开。",
          policy_loosened: "设置只能收紧文件策略 {policy}，不能放宽。",
          policy_unknown: "不存在文件策略 {policy}。",
          privacy_fixed: "文件是否公开取决于其附加的位置。",
          scan_pending: "正在检查文件是否含有病毒。请稍后重试。",
          store_not_configured: "文件存储不可用。请稍后重试。",
          too_large: "文件过大：最多 {limit}。",
          transfer_incomplete: "文件的部分内容尚未上传。",
          transfer_not_found: "此上传不存在或已过期。",
          type_not_allowed: "此处不能添加 {content_type} 类型的文件。",
        },
        forbidden: "您无权执行此操作。",
        integration: {
          idempotency_key_invalid: "请使用不超过 200 个字符的 Idempotency-Key。",
          idempotency_key_reused: "此 Idempotency-Key 已用于另一个请求。",
          scope_invalid: "{scope} 不是有效的范围：请使用 <resource>:read 或 <resource>:write。",
          scope_missing: "此客户端未被授予范围 {scope}。",
          service_user_not_external: "服务账户必须是无法访问 Desk 的网站用户。",
          service_user_party: "服务账户必须是此交易方的成员，且不属于其他任何交易方。",
        },
        internal: "出现了问题。请稍后重试。",
        launcher: {
          _generic: "无法加载应用。请重试。",
          app_unavailable: "此应用不可用。",
        },
        not_found: "此记录不存在，或您无权查看。",
        party: {
          code_immutable: "代码创建后无法更改。",
          code_invalid: "请使用小写字母、数字和下划线，并以字母开头。",
          identifier_invalid: "{value} 不是有效的 {identifier_type}。",
          member_desk_access: "参与方成员不能拥有 Desk 访问权限。",
          member_duplicate: "该用户已是此参与方的成员。",
          member_not_external: "只有网站用户才能成为参与方的成员。",
          parent_cycle: "参与方不能直接或间接地成为自己的上级。",
          pattern_invalid: "验证模式不是有效的正则表达式。",
          type_inactive: "参与方类型 {party_type} 未启用。",
          validity_invalid: "结束日期不能早于开始日期。",
        },
        privacy: {
          already_restricted: "此人的数据处理已受到限制。",
          last_system_manager: "这是最后一个启用的 System Manager：请先将该角色授予其他人。",
          not_restricted: "此人的数据处理未受到限制。",
          notice_required: "在解除限制之前，请先告知本人限制将被解除。",
          restricted: "此人的数据处理受到限制：该记录只能查看。",
          standard_account: "Administrator 和 Guest 账户无法删除。",
          subject_not_found: "没有此人。",
        },
        rate_limited: "请求过多。请在 {retry_after} 秒后重试。",
        records: {
          code_invalid: "请使用小写字母、数字和连字符，并以字母开头。",
          declared_record: "这是受控记录：不能删除，只能在保留期结束时处置。",
          hold_active: "请先解除此保全，再将其删除。",
          hold_period_invalid: "结束日期不能早于开始日期。",
          hold_released: "已解除的保全无法更改。",
          hold_scope_incomplete: "请说明此保全涵盖哪些记录。",
          legal_hold: "此记录处于法律保全状态：无法更改或删除。",
          period_required: "请指定至少一年或一个月的保留期，或永久保留。",
        },
        session_expired: "您的会话已过期。请重新登录。",
        validation_failed: "部分值无效。",
      },
    },
  },
};
