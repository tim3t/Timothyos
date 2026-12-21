# Listening Post receiver lock for the terminal (P3, 21 Dec).
# Installed root-owned as /usr/local/share/listening-post/lock-aliases.sh and read by one line at the
# end of ~/.bashrc. Every command that uses the receiver goes through sdr-hold, so the terminal and
# Bridge never fight over it: a busy receiver says who has it and runs nothing.
# Escape hatch (rarely needed): `command rtl_fm ...` or `~/fmrec.sh ...` skip the lock.
# Functions, not aliases, and never exported: scripts call the real programs inside a held run.

for _lp in fmrec fmscan fmtune planes; do unalias "$_lp" 2>/dev/null; done
unset _lp

function fmrec  { sdr-hold fmrec  "$HOME/fmrec.sh"  "$@"; }
function fmscan { sdr-hold fmscan "$HOME/fmscan.sh" "$@"; }
function fmtune { sdr-hold fmtune "$HOME/fmtune.sh" "$@"; }
function planes { sdr-hold planes "$HOME/planes.sh" "$@"; }

function rtl_fm    { sdr-hold rtl_fm    /usr/bin/rtl_fm    "$@"; }
function rtl_power { sdr-hold rtl_power /usr/bin/rtl_power "$@"; }
function rtl_sdr   { sdr-hold rtl_sdr   /usr/bin/rtl_sdr   "$@"; }
function rtl_tcp   { sdr-hold rtl_tcp   /usr/bin/rtl_tcp   "$@"; }
function rtl_test  { sdr-hold rtl_test  /usr/bin/rtl_test  "$@"; }
function rtl_adsb  { sdr-hold rtl_adsb  /usr/bin/rtl_adsb  "$@"; }
