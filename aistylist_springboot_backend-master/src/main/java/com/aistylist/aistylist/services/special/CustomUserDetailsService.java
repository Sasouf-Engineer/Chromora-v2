package com.aistylist.aistylist.services.special;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.jpa.repoes.UserJpaRepo;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService{

    private final UserJpaRepo userJpaRepo; 

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException{
        /*While the method has username in it, it's going to take the email for a more professional
         * approach
         */

         UserJpa user = userJpaRepo.findByEmail(email).orElseThrow(()->new UsernameNotFoundException("User not found"));
        return new User(user.getEmail(), user.getHashedPassword(),getAuthority());
    }


    private Collection<? extends GrantedAuthority> getAuthority(){
        SimpleGrantedAuthority grantedAuthority = new SimpleGrantedAuthority("ROLE_USER");
        return List.of(grantedAuthority);
    }
    

}
