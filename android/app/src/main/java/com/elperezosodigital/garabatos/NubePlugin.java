package com.elperezosodigital.garabatos;

import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationClient;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.common.api.Scope;
import java.util.Collections;

/** Pide a Google un permiso corto, solo para los archivos que crea la app. Google guarda la sesión, no la app. */
@CapacitorPlugin(name = "Nube")
public class NubePlugin extends Plugin {

    private static final Scope PERMISO = new Scope("https://www.googleapis.com/auth/drive.file");
    private ActivityResultLauncher<IntentSenderRequest> pantalla;
    private PluginCall enEspera;

    @Override
    public void load() {
        pantalla = bridge.registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), this::alVolver);
    }

    private AuthorizationClient google() {
        return Identity.getAuthorizationClient(getActivity());
    }

    @PluginMethod
    public void token(PluginCall call) {
        boolean interactivo = Boolean.TRUE.equals(call.getBoolean("interactivo", false));
        AuthorizationRequest pedido = AuthorizationRequest.builder().setRequestedScopes(Collections.singletonList(PERMISO)).build();
        google()
            .authorize(pedido)
            .addOnSuccessListener(r -> {
                if (!r.hasResolution()) {
                    entregar(call, r);
                } else if (!interactivo) {
                    call.reject("Falta el permiso", "PERMISO");
                } else {
                    if (enEspera != null) enEspera.reject("Se pidió otra vez", "CANCELADO");
                    enEspera = call;
                    pantalla.launch(new IntentSenderRequest.Builder(r.getPendingIntent().getIntentSender()).build());
                }
            })
            .addOnFailureListener(e -> fallar(call, e));
    }

    private void alVolver(ActivityResult r) {
        PluginCall call = enEspera;
        enEspera = null;
        if (call == null) return;
        try {
            entregar(call, google().getAuthorizationResultFromIntent(r.getData()));
        } catch (ApiException e) {
            fallar(call, e);
        }
    }

    private void entregar(PluginCall call, AuthorizationResult r) {
        if (r.getAccessToken() == null || !r.getGrantedScopes().contains(PERMISO.getScopeUri())) {
            call.reject("No dio el permiso", "PERMISO");
            return;
        }
        call.resolve(new JSObject().put("token", r.getAccessToken()));
    }

    private void fallar(PluginCall call, Exception e) {
        int estado = e instanceof ApiException ? ((ApiException) e).getStatusCode() : 0;
        boolean permiso = estado == CommonStatusCodes.SIGN_IN_REQUIRED || estado == CommonStatusCodes.RESOLUTION_REQUIRED;
        call.reject("Google: " + e.getMessage(), permiso ? "PERMISO" : "GOOGLE_" + estado, e);
    }

    @PluginMethod
    public void olvidar(PluginCall call) {
        google()
            .clearToken(ClearTokenRequest.builder().setToken(call.getString("token", "")).build())
            .addOnCompleteListener(t -> call.resolve());
    }

    @PluginMethod
    public void salir(PluginCall call) {
        Identity.getSignInClient(getActivity()).signOut().addOnCompleteListener(t -> call.resolve());
    }
}
