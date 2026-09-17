```mermaid
flowchart TD
    MOUNT["App Mount<br/>AuthGate.useEffect"]

    CHECK_LS{{"localStorage<br/>'auth' ada?"}}

    NO_LS["setLoading(false)<br/>tampilkan LoginForm"]

    API_CHECK["checkSession()<br/>API call ke /check-session"]

    CHECK_VALID{{"Session<br/>valid?"}}

    SUCCESS["setStoredAuth<br/>update user<br/>login(user)<br/>tampilkan RouterProvider"]

    FAIL["clearStoredAuth()<br/>logout()<br/>tampilkan LoginForm"]

    subgraph TOKEN_REFRESH["Axios 401 Interceptor"]
        T401["Response 401"]
        REFRESH["refreshAccessToken()"]
        RETRY["Retry original request"]
        FAIL_REFRESH["Reject error ke caller"]
    end

    MOUNT --> CHECK_LS

    CHECK_LS -- "Tidak ada" --> NO_LS
    CHECK_LS -- "Ada" --> API_CHECK

    API_CHECK --> CHECK_VALID

    CHECK_VALID -- "Ya" --> SUCCESS
    CHECK_VALID -- "Tidak" --> FAIL

    T401 --> REFRESH
    REFRESH -- "Berhasil" --> RETRY
    REFRESH -- "Gagal" --> FAIL_REFRESH

    style TOKEN_REFRESH fill:#3a2a1e,color:#fff
```